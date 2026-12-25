import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  Clock3,
  Flag,
  Image,
  MessageCircleHeart,
  Music2,
  Pill,
  PhoneMissed,
  ShieldAlert,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import {
  createRecommendationRuntime,
  getEligibleRecommendationConfigs,
  HOME_RECOMMENDATION_CONFIGS,
  type HomeRecommendationConfig,
  type HomeRecommendationKind,
  type RecommendationRuntimeState,
} from "../home-right-content";
import { getActiveFamilyRelationships } from "../elder-profile";
import type { HomeNotificationQueueItem } from "../home-notification-queue";
import type {
  AcceptanceRightContentScenario,
} from "./InteractionAcceptanceConsole";

interface RailReminder {
  id: string;
  time: string;
  scheduledAt?: string;
  name: string;
  status: "pending" | "completed";
  priority?: "P0" | "P1" | "P2";
  category?: "medication" | "schedule";
  ctaTitle?: string;
}

interface RailMessage {
  sender: string;
  played: boolean;
  type?: "voice" | "text" | "photo" | "call_log";
  deliveryStatus?: "sending" | "failed" | "delivered";
}

type RightContentSource = "p1" | "time" | "family" | "recommendation" | "assistant" | "empty";

interface RightContentItem {
  id: string;
  source: RightContentSource;
  kind: "medication" | "schedule" | "activity" | "missed-call" | "message" | "album" | "assistant" | HomeRecommendationKind | "empty";
  title: string;
  subtitle: string;
  count?: number;
  Icon: LucideIcon;
  recommendation?: HomeRecommendationConfig;
  reminderIds?: string[];
  minutesUntil?: number;
  messageSender?: string;
}

interface HomeTaskRailProps {
  now: Date;
  reminders: RailReminder[];
  messages: RailMessage[];
  albumUnreadCount: number;
  missedCallCount: number;
  onOpenReminder: (id: string, minutesUntil: number) => void;
  onOpenTodayOverview: () => void;
  onOpenMessages: (sender?: string) => void;
  onOpenCommunity: () => void;
  onOpenContacts: () => void;
  onOpenAlbum: () => void;
  onOpenAssistant: () => void;
  onOpenRecommendation: (kind: HomeRecommendationKind, recommendation?: HomeRecommendationConfig) => void;
  activityRecommendations: HomeRecommendationConfig[];
  showPresetActivityRecommendation: boolean;
  acceptanceRightContentScenario?: AcceptanceRightContentScenario;
  acceptanceRightContentApplySignal?: number;
  acceptanceRightContentActionSignal?: number;
  acceptanceRevision?: number;
  notificationQueue?: HomeNotificationQueueItem[];
}

const senderRelation = (sender?: string) => sender?.match(/^(女儿|儿子|孙女|孙子|老伴)/)?.[1] ?? sender ?? "家人";
const activeFamilyContactNames = new Set(getActiveFamilyRelationships().map((relationship) => relationship.displayName));

export default function HomeTaskRail({
  now,
  reminders,
  messages,
  albumUnreadCount,
  missedCallCount,
  onOpenReminder,
  onOpenTodayOverview,
  onOpenMessages,
  onOpenCommunity,
  onOpenContacts,
  onOpenAlbum,
  onOpenAssistant,
  onOpenRecommendation,
  activityRecommendations,
  showPresetActivityRecommendation,
  acceptanceRightContentScenario = "default",
  acceptanceRightContentApplySignal = 0,
  acceptanceRightContentActionSignal = 0,
  acceptanceRevision = 0,
  notificationQueue = [],
}: HomeTaskRailProps) {
  const [recommendationRuntime, setRecommendationRuntime] = useState<Record<string, RecommendationRuntimeState>>(createRecommendationRuntime);
  const [activeRecommendationId, setActiveRecommendationId] = useState(HOME_RECOMMENDATION_CONFIGS[0].contentId);
  const [isInteractionLocked, setIsInteractionLocked] = useState(false);
  const [frozenRightContentItems, setFrozenRightContentItems] = useState<RightContentItem[] | null>(null);
  const [hasAppliedLockedUpdate, setHasAppliedLockedUpdate] = useState(false);
  const [dailyRecommendationsExpired, setDailyRecommendationsExpired] = useState(false);
  const [aiFallbackHasPendingMessage, setAiFallbackHasPendingMessage] = useState(false);
  const interactionTimerRef = useRef<number | null>(null);
  const recommendationDayRef = useRef("");
  const handledActionSignalRef = useRef(acceptanceRightContentActionSignal);
  const handledAiApplySignalRef = useRef(acceptanceRightContentApplySignal);
  const nowTimestamp = now.getTime();
  const reminderTimestamp = (item: RailReminder) => {
    if (item.scheduledAt) return new Date(item.scheduledAt).getTime();
    const fallback = new Date(now);
    const [hours, minutes] = item.time.split(":").map(Number);
    fallback.setHours(hours, minutes, 0, 0);
    return fallback.getTime();
  };
  const p0Tasks = useMemo(() => reminders.filter((item) => (item.priority ?? "P0") === "P0"), [reminders]);

  const dueTasks = p0Tasks
    .filter((item) => {
      const elapsedSeconds = (nowTimestamp - reminderTimestamp(item)) / 1000;
      return item.status === "pending" && elapsedSeconds >= 0 && elapsedSeconds < 30 * 60;
    })
    .sort((first, second) => reminderTimestamp(first) - reminderTimestamp(second));
  const upcomingTasks = p0Tasks
    .filter((item) => {
      const secondsUntil = (reminderTimestamp(item) - nowTimestamp) / 1000;
      return item.status === "pending" && secondsUntil > 0 && secondsUntil <= 30 * 60;
    })
    .sort((first, second) => reminderTimestamp(first) - reminderTimestamp(second));

  const recommendationPool = useMemo(() => [
    ...HOME_RECOMMENDATION_CONFIGS.filter((item) => item.kind !== "community"
      || (showPresetActivityRecommendation && !activityRecommendations.some((row) => row.activityId === item.activityId))),
    ...activityRecommendations,
  ], [activityRecommendations, showPresetActivityRecommendation]);
  const recommendationConfigs = useMemo(() => acceptanceRightContentScenario === "no-content"
    || acceptanceRightContentScenario === "next-day-exit"
    || acceptanceRightContentScenario === "ai-assistant-fallback"
    || acceptanceRightContentScenario === "same-priority-event-content"
    ? []
    : recommendationPool.filter((item) => !dailyRecommendationsExpired || item.sharedActivityRecommendationId).map((item) => (
      ["third-party-entertainment", "third-party-entertainment-failure"].includes(acceptanceRightContentScenario)
        ? { ...item, enabled: item.kind === "entertainment" }
        : acceptanceRightContentScenario === "single-recommendation"
        ? { ...item, enabled: item.contentId === HOME_RECOMMENDATION_CONFIGS[0].contentId }
        : acceptanceRightContentScenario === "recommendation-order"
          ? { ...item, displayDurationMs: 3_200 }
          : item
    )), [acceptanceRightContentScenario, dailyRecommendationsExpired, recommendationPool]);
  const eligibleRecommendations = useMemo(() => getEligibleRecommendationConfigs(
    recommendationConfigs,
    now,
    "elder",
    recommendationRuntime,
  ), [now, recommendationConfigs, recommendationRuntime]);
  const activeRecommendation = eligibleRecommendations.find((item) => item.contentId === activeRecommendationId)
    ?? eligibleRecommendations[0]
    ?? null;
  const recommendationOrderKey = JSON.stringify(eligibleRecommendations.map((item) => item.contentId));

  useEffect(() => () => {
    if (interactionTimerRef.current) window.clearTimeout(interactionTimerRef.current);
  }, []);

  useEffect(() => {
    setRecommendationRuntime(createRecommendationRuntime());
    setActiveRecommendationId(HOME_RECOMMENDATION_CONFIGS[0].contentId);
    setHasAppliedLockedUpdate(false);
    setIsInteractionLocked(acceptanceRightContentScenario === "interaction-locked");
    setFrozenRightContentItems(null);
    setDailyRecommendationsExpired(acceptanceRightContentScenario === "next-day-exit");
    setAiFallbackHasPendingMessage(false);
  }, [acceptanceRevision, acceptanceRightContentScenario]);

  useEffect(() => {
    const dayKey = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");
    const previousDayKey = recommendationDayRef.current;
    recommendationDayRef.current = dayKey;
    if (previousDayKey && dayKey > previousDayKey) setDailyRecommendationsExpired(true);
  }, [now]);

  useEffect(() => {
    if (isInteractionLocked || !activeRecommendation) return;
    const timer = window.setTimeout(() => {
      const finishedId = activeRecommendation.contentId;
      const currentIndex = eligibleRecommendations.findIndex((item) => item.contentId === finishedId);
      const next = eligibleRecommendations[currentIndex + 1] ?? eligibleRecommendations[0];
      if (next && next.contentId !== finishedId) setActiveRecommendationId(next.contentId);
    }, activeRecommendation.displayDurationMs);
    return () => window.clearTimeout(timer);
  }, [
    activeRecommendation?.contentId,
    activeRecommendation?.displayDurationMs,
    isInteractionLocked,
    recommendationOrderKey,
  ]);

  useEffect(() => {
    if (acceptanceRightContentApplySignal <= 0 || acceptanceRightContentScenario !== "interaction-locked") return;
    setHasAppliedLockedUpdate(true);
    setIsInteractionLocked(false);
    setFrozenRightContentItems(null);
  }, [acceptanceRightContentApplySignal, acceptanceRightContentScenario]);

  useEffect(() => {
    if (acceptanceRightContentApplySignal <= 0) {
      handledAiApplySignalRef.current = 0;
      return;
    }
    if (acceptanceRightContentScenario !== "ai-assistant-fallback"
      || handledAiApplySignalRef.current === acceptanceRightContentApplySignal) return;
    handledAiApplySignalRef.current = acceptanceRightContentApplySignal;
    setAiFallbackHasPendingMessage((current) => !current);
  }, [acceptanceRightContentApplySignal, acceptanceRightContentScenario]);

  const beginContentInteraction = (contentItems: RightContentItem[]) => {
    if (interactionTimerRef.current) window.clearTimeout(interactionTimerRef.current);
    setFrozenRightContentItems(contentItems);
    setIsInteractionLocked(true);
  };

  const finishContentInteraction = () => {
    if (acceptanceRightContentScenario === "interaction-locked" && !hasAppliedLockedUpdate) return;
    interactionTimerRef.current = window.setTimeout(() => {
      setFrozenRightContentItems(null);
      setIsInteractionLocked(false);
    }, 800);
  };

  const suppressLivePools = [
    "recommendations-only",
    "recommendation-order",
    "single-recommendation",
    "third-party-entertainment",
    "third-party-entertainment-failure",
    "no-content",
    "ai-assistant-fallback",
    "next-day-exit",
    "activity-updated",
    "activity-cancelled",
  ].includes(acceptanceRightContentScenario);
  const familyUnreadMessages = messages.filter((item) => (
    !item.played
    && item.sender !== "您 (我)"
    && item.deliveryStatus !== "failed"
    && item.type !== "photo"
    && item.type !== "call_log"
    && activeFamilyContactNames.has(item.sender)
  ));
  const familyUnreadSenderNames = [...new Set(familyUnreadMessages.map((item) => item.sender))];
  const messageCount = acceptanceRightContentScenario === "new-message"
    ? Math.max(3, familyUnreadMessages.length)
    : acceptanceRightContentScenario === "time-and-family"
      ? Math.max(2, familyUnreadMessages.length)
      : acceptanceRightContentScenario === "interaction-locked"
        ? hasAppliedLockedUpdate ? Math.max(2, familyUnreadMessages.length) : 0
        : suppressLivePools || acceptanceRightContentScenario === "new-album" || acceptanceRightContentScenario === "missed-call"
          ? 0
          : familyUnreadMessages.length;
  const visibleAlbumUnreadCount = acceptanceRightContentScenario === "new-album"
    ? albumUnreadCount
    : suppressLivePools || ["new-message", "missed-call", "interaction-locked"].includes(acceptanceRightContentScenario)
      ? 0
      : albumUnreadCount;
  const visibleMissedCallCount = acceptanceRightContentScenario === "missed-call"
    ? Math.max(2, missedCallCount)
    : suppressLivePools || acceptanceRightContentScenario !== "default"
      ? 0
      : missedCallCount;

  const currentTask = dueTasks[0] ?? upcomingTasks[0];
  const currentTaskIsDue = currentTask ? nowTimestamp >= reminderTimestamp(currentTask) : false;
  const currentTaskGroup = currentTask
    ? (currentTaskIsDue ? dueTasks : upcomingTasks).filter((item) => (
        item.time === currentTask.time
        && item.scheduledAt === currentTask.scheduledAt
        && (item.category === "schedule") === (currentTask.category === "schedule")
      ))
    : [];
  const currentTaskCount = Math.max(1, currentTaskGroup.length);
  const timeItems: RightContentItem[] = suppressLivePools || ["new-message", "new-album", "missed-call", "interaction-locked"].includes(acceptanceRightContentScenario)
    ? []
    : acceptanceRightContentScenario === "activity-updated"
      ? [{
          id: "activity-updated",
          source: "time",
          kind: "activity",
          title: "活动信息已更新",
          subtitle: "14:00 社区剪纸活动 · 社区活动室2",
          Icon: Flag,
        }]
      : acceptanceRightContentScenario === "activity-cancelled"
        ? []
    : ["time-and-family", "activity-upcoming"].includes(acceptanceRightContentScenario)
      ? [{
          id: "activity-upcoming",
          source: "time",
          kind: "activity",
          title: "活动快开始了",
          subtitle: "13:10 社区剪纸活动",
          Icon: Flag,
        }]
      : acceptanceRightContentScenario === "activity-started"
        ? [{
            id: "activity-started",
            source: "p1",
            kind: "activity",
            title: "活动开始了",
            subtitle: "社区剪纸活动",
            Icon: Flag,
          }]
      : acceptanceRightContentScenario === "activity-reminder-valid"
        ? [{
            id: "activity-reminder-valid",
            source: "time",
            kind: "activity",
            title: "活动开始提醒",
            subtitle: "10:00 社区剪纸活动",
            Icon: Flag,
          }]
      : currentTask
        ? [{
            id: currentTask.id,
            source: currentTaskIsDue ? "p1" : "time",
            kind: currentTask.category === "schedule" ? "schedule" : "medication",
            title: currentTask.category === "schedule"
              ? (currentTaskIsDue ? "该做事项了" : "事项时间快到了")
              : (currentTaskIsDue ? "该用药了" : "用药时间快到了"),
            subtitle: currentTaskCount > 1
              ? currentTaskIsDue
                ? `有${currentTaskCount}项${currentTask.category === "schedule" ? "事项" : "用药"}待完成`
                : `${currentTask.time} 有${currentTaskCount}项${currentTask.category === "schedule" ? "事项" : "用药"}`
              : `${currentTaskIsDue ? "" : `${currentTask.time} `}${currentTask.name}`,
            Icon: currentTask.category === "schedule" ? CalendarDays : Pill,
            reminderIds: currentTaskGroup.map((item) => item.id),
            minutesUntil: Math.max(0, Math.ceil((reminderTimestamp(currentTask) - nowTimestamp) / 60_000)),
          }]
        : [];

  const familyItems = [
    visibleMissedCallCount > 0 ? {
      id: "family-missed-call",
      source: "family" as const,
      kind: "missed-call" as const,
      title: "您有未接来电",
      subtitle: visibleMissedCallCount > 1 ? `共${visibleMissedCallCount}次未接来电` : "家人",
      count: visibleMissedCallCount,
      Icon: PhoneMissed,
    } : null,
    messageCount > 0 ? {
      id: "family-messages",
      source: "family" as const,
      kind: "message" as const,
      title: "家人给您留言了",
      subtitle: messageCount > 1 ? `共${messageCount}条新留言` : senderRelation(familyUnreadMessages[0]?.sender),
      count: messageCount,
      Icon: MessageCircleHeart,
      messageSender: familyUnreadSenderNames.length === 1 ? familyUnreadSenderNames[0] : undefined,
    } : null,
    visibleAlbumUnreadCount > 0 ? {
      id: "family-album",
      source: "family" as const,
      kind: "album" as const,
      title: "家人分享了新影像",
      subtitle: visibleAlbumUnreadCount > 1 ? `共${visibleAlbumUnreadCount}项新影像` : "女儿小敏",
      count: visibleAlbumUnreadCount,
      Icon: Image,
    } : null,
  ].filter(Boolean) as RightContentItem[];

  const recommendationItem: RightContentItem = activeRecommendation ? {
    id: activeRecommendation.contentId,
    source: "recommendation",
    kind: activeRecommendation.kind,
    title: activeRecommendation.title,
    subtitle: activeRecommendation.kind === "entertainment"
      ? "按一下观看"
      : (activeRecommendation.subtitle ?? ""),
    Icon: activeRecommendation.kind === "security"
      ? ShieldAlert
      : activeRecommendation.kind === "community"
        ? Flag
        : activeRecommendation.kind === "service"
          ? Wrench
          : Music2,
    recommendation: activeRecommendation,
  } : {
    id: "ai-assistant-fallback",
    source: "assistant",
    kind: "assistant",
    title: "小达在这里",
    subtitle: "按一下开始语音对话",
    Icon: MessageCircleHeart,
  };

  const pendingNotificationCount = notificationQueue.filter((item) => item.status === "pending").length;
  const queuePrimaryContent = acceptanceRightContentScenario === "same-priority-event-content"
    ? timeItems[0]
      ? { ...timeItems[0], count: pendingNotificationCount }
      : null
    : null;
  const aiFallbackIncomingItem: RightContentItem | null = acceptanceRightContentScenario === "ai-assistant-fallback"
    && aiFallbackHasPendingMessage
    ? {
        id: "ai-fallback-low-priority-message",
        source: "recommendation",
        kind: "security",
        title: "社区防骗提醒",
        subtitle: "按一下查看",
        Icon: ShieldAlert,
      }
    : null;
  const latestMergedItems = queuePrimaryContent
    ? [queuePrimaryContent]
    : aiFallbackIncomingItem
      ? [aiFallbackIncomingItem]
    : [...timeItems, ...familyItems, recommendationItem].slice(0, 1);
  const mergedItems = isInteractionLocked && frozenRightContentItems
    && frozenRightContentItems.every((item) => item.kind !== "community"
      || recommendationConfigs.some((config) => config.contentId === item.id && config.enabled))
    ? frozenRightContentItems
    : latestMergedItems;
  const primaryContent = mergedItems[0] ?? recommendationItem;
  const sourceLabel: Record<RightContentSource, string> = {
    p1: "到点提醒",
    time: "时间提醒",
    family: "家庭互动",
    recommendation: "今日推荐",
    assistant: "AI 语音",
    empty: "暂无内容",
  };

  const activateContent = (item: RightContentItem) => {
    if (item.kind === "medication" || item.kind === "schedule") {
      if (item.reminderIds?.length === 1) {
        onOpenReminder(item.reminderIds[0], item.minutesUntil ?? 0);
      } else {
        onOpenTodayOverview();
      }
    }
    else if (item.kind === "activity") onOpenCommunity();
    else if (item.kind === "missed-call") onOpenContacts();
    else if (item.kind === "message") onOpenMessages(item.messageSender);
    else if (item.kind === "album") onOpenAlbum();
    else if (item.kind === "assistant") onOpenAssistant();
    else if (item.kind === "empty") return;
    else {
      const entertainmentFailed = acceptanceRightContentScenario === "third-party-entertainment-failure"
        && item.kind === "entertainment";
      if (item.source === "recommendation" && item.recommendation && !entertainmentFailed) {
        const recommendationId = item.recommendation.contentId;
        setRecommendationRuntime((runtime) => ({
          ...runtime,
          [recommendationId]: {
            viewed: true,
          },
        }));
      }
      onOpenRecommendation(item.kind, item.recommendation);
    }
  };

  const primaryContentRef = useRef(primaryContent);
  const activateContentRef = useRef(activateContent);
  primaryContentRef.current = primaryContent;
  activateContentRef.current = activateContent;

  useEffect(() => {
    if (acceptanceRightContentActionSignal <= 0) {
      handledActionSignalRef.current = 0;
      return;
    }
    if (handledActionSignalRef.current === acceptanceRightContentActionSignal) return;
    handledActionSignalRef.current = acceptanceRightContentActionSignal;
    activateContentRef.current(primaryContentRef.current);
  }, [acceptanceRightContentActionSignal]);

  const contentClass = (item: RightContentItem) => `is-${item.source} is-${item.kind}`;

  return (
    <aside className="task-rail" aria-label="首页右侧内容">
      <section className="primary-task">
        <div
          className="right-content-deck"
          onPointerDown={() => beginContentInteraction(mergedItems)}
          onPointerUp={finishContentInteraction}
          onPointerCancel={finishContentInteraction}
        >
          <button
            type="button"
            className={`medicine-orb ${contentClass(primaryContent)}`}
            onClick={() => activateContent(primaryContent)}
            disabled={primaryContent.source === "empty"}
            aria-label={`${sourceLabel[primaryContent.source]}：${primaryContent.title} ${primaryContent.subtitle}`}
          >
            {primaryContent.count && primaryContent.count > 0 && (
              <span className="recommendation-count" aria-hidden="true">{primaryContent.count}</span>
            )}
            <primaryContent.Icon aria-hidden="true" />
            <strong>{primaryContent.title}</strong>
            <small>{primaryContent.subtitle}</small>
          </button>

          {acceptanceRightContentScenario === "interaction-locked" && !hasAppliedLockedUpdate && (
            <div className="right-content-pending" role="status">
              <Clock3 aria-hidden="true" />正在查看，新留言将在操作结束后显示
            </div>
          )}
        </div>
        <div className="today-overview-entry-group">
          <button
            type="button"
            className="today-overview-button"
            onClick={onOpenTodayOverview}
            aria-label="打开今日全览"
          >
            <CalendarDays aria-hidden="true" />
            <strong>今日全览</strong>
          </button>
        </div>
      </section>

    </aside>
  );
}

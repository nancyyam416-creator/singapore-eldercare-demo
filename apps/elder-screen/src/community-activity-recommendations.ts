import {
  communityActivityRecommendationNow,
  readSharedCommunityActivityRecommendations,
  subscribeSharedCommunityActivityRecommendations,
} from "../../产品理解/90 原型与Mock素材/mock/社区活动推荐共享Mock.js";
import { getActivationCommunityById } from "./activation-communities";
import type { ActivationContractState } from "./activation-contract";
import type { HomeRecommendationConfig } from "./home-right-content";
import type { CommunityActivity } from "./types";

interface SharedActivityRecommendation {
  id: string;
  projectId: string;
  activityId: string;
  name: string;
  startsAt: string;
  endsAt: string;
  displayOrder: number;
  durationSeconds: number;
  activity: {
    id: string;
    title: string;
    category?: string;
    summary?: string;
    startAt: string;
    endAt: string;
    publishAt: string;
    registrationStartAt?: string;
    registrationEndAt?: string;
    location: string;
    coverUrl?: string;
    contact?: string;
  };
}

export { subscribeSharedCommunityActivityRecommendations };

export const getActivityRecommendationProject = (
  contract: ActivationContractState,
  previewCommunityId?: string,
) => {
  const deviceProject = contract.device.projectId;
  const profileProject = contract.elderly.projectId
    ?? getActivationCommunityById(contract.elderly.communityId)?.projectId;
  if (deviceProject && profileProject && deviceProject !== profileProject) return null;
  if (deviceProject || profileProject) return deviceProject ?? profileProject;
  if (contract.device.boundElderlyId || contract.elderly.communityId) return null;
  return getActivationCommunityById(previewCommunityId)?.projectId ?? null;
};

export const getHomePreviewTime = (override?: string | null, actual = new Date()) => {
  if (!override) return actual;
  if (override.includes("T")) return new Date(override);
  const date = communityActivityRecommendationNow(actual).slice(0, 10);
  return new Date(`${date}T${override}:00+08:00`);
};

const singaporeTimestamp = (minute: string) => `${minute}:00+08:00`;

export const readHomeActivityRecommendations = (projectId: string | null, now: Date) => {
  if (!projectId) return [];
  const rows = readSharedCommunityActivityRecommendations(projectId, now) as SharedActivityRecommendation[];
  const activityIds = new Set<string>();
  return [...rows].sort((first, second) => first.displayOrder - second.displayOrder || first.id.localeCompare(second.id))
    .filter((row) => {
      if (activityIds.has(row.activityId)) return false;
      activityIds.add(row.activityId);
      return true;
    });
};

export const toHomeActivityRecommendation = (row: SharedActivityRecommendation): HomeRecommendationConfig => ({
  contentId: `shared-activity:${row.projectId}:${row.id}`,
  kind: "community",
  activityId: row.activityId,
  sharedActivityRecommendationId: row.id,
  title: row.name || row.activity.title,
  subtitle: "按一下查看活动",
  applicableAudiences: ["elder"],
  effectiveAt: singaporeTimestamp(row.startsAt),
  // The shared contract uses inclusive minute precision for the plan's final minute.
  expiresAt: `${row.endsAt}:59.999+08:00`,
  enabled: true,
  displayOrder: row.displayOrder,
  publishedAt: singaporeTimestamp(row.activity.publishAt),
  displayDurationMs: Number.isFinite(row.durationSeconds) && row.durationSeconds > 0 ? row.durationSeconds * 1000 : 30_000,
});

export const toRecommendedActivity = (row: SharedActivityRecommendation, now: Date, existing?: CommunityActivity): CommunityActivity => {
  const activity = row.activity;
  const minute = communityActivityRecommendationNow(now);
  const start = activity.startAt.replace("T", " ");
  const end = activity.endAt.slice(0, 10) === activity.startAt.slice(0, 10)
    ? activity.endAt.slice(11)
    : activity.endAt.replace("T", " ");
  return {
    liveEnabled: false,
    liveStatus: "not_started",
    ...existing,
    id: activity.id,
    title: activity.title,
    time: start && end ? `${start} – ${end}` : start || end,
    location: activity.location,
    spotsLeft: existing?.spotsLeft,
    tag: activity.category || "社区活动",
    imageUrl: activity.coverUrl || existing?.imageUrl || "",
    description: activity.summary,
    contact: activity.contact,
    status: activity.startAt <= minute ? "ongoing" : "registration",
    participationUnavailableReason: activity.registrationStartAt && minute < activity.registrationStartAt
      ? "参加意向提交尚未开始"
      : !activity.registrationStartAt || !activity.registrationEndAt || minute >= activity.registrationEndAt
        ? "当前不接受参加意向"
        : undefined,
  };
};

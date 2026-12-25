const cookiePrefix = "u2g_activity_recommendations_v1";
const changeEvent = "u2g:activity-recommendations-changed";
const canAccessBrowser = () => typeof window !== "undefined" && typeof document !== "undefined";
const cookieValue = (name) => document.cookie.split(";").map(value => value.trim()).find(value => value.startsWith(`${name}=`))?.slice(name.length + 1);
const singaporeClock = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Singapore", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
export const communityActivityRecommendationNow = (date = new Date()) => singaporeClock.format(date).replace(" ", "T");
export const recommendationLocalMinute = (value) => /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(String(value ?? ""))
  ? String(value).slice(0, 16).replace(" ", "T") : "";

export const communityActivitySourceBounds = (activity) => ({
  publishAt: recommendationLocalMinute(activity?.publishedAt || activity?.publishAt),
  endAt: recommendationLocalMinute(activity?.endAt),
});

export const isCommunityActivityRecommendationSource = (activity, projectId, now = communityActivityRecommendationNow()) => {
  const { publishAt, endAt } = communityActivitySourceBounds(activity);
  return Boolean(projectId && activity?.id && activity.projectId === projectId && !activity.isOffline
    && (!activity.publishStatus || activity.publishStatus === "published")
    && publishAt && endAt && publishAt <= now && now < endAt);
};

function readRecords() {
  const manifest = cookieValue(`${cookiePrefix}_manifest`);
  if (!manifest) return [];
  try {
    const [revision, size] = manifest.split(":");
    const length = Number(size);
    if (!/^[a-z0-9]+$/.test(revision) || !Number.isInteger(length) || length < 1 || length > 20) return [];
    const chunks = Array.from({ length }, (_, index) => cookieValue(`${cookiePrefix}_${revision}_${index}`));
    if (chunks.some(chunk => chunk === undefined)) return [];
    const records = JSON.parse(decodeURIComponent(chunks.join("")));
    return Array.isArray(records) ? records : [];
  } catch {
    return [];
  }
}

export function publishSharedCommunityActivityRecommendations(plans, activities, overrides = {}) {
  if (!canAccessBrowser()) return;
  const records = plans.filter(plan => plan.type === "activity" && plan.activityRecommendationConfigured && plan.enabled).flatMap(plan => {
    const activityId = plan.activityId || plan.sourceId;
    const item = activities.find(activity => activity.id === activityId && activity.projectId === plan.projectId);
    const { publishAt, endAt } = communityActivitySourceBounds(item);
    if (!item || item.isOffline || !publishAt || !endAt) return [];
    const activity = {
      id: item.id, projectId: item.projectId, communityId: item.communityId, title: item.title, category: item.activityScopeName || item.category,
      summary: item.description || item.summary, startAt: recommendationLocalMinute(item.startAt), endAt, publishAt,
      registrationStartAt: recommendationLocalMinute(item.registrationStartAt), registrationEndAt: recommendationLocalMinute(item.registrationEndAt),
      location: item.location, isOffline: false, coverUrl: item.coverUrl, contact: item.contact, capacity: item.capacity,
    };
    const startsAt = recommendationLocalMinute(plan.startsAt);
    const endsAt = recommendationLocalMinute(plan.endsAt);
    if (!startsAt || !endsAt || startsAt >= endsAt) return [];
    const days = Object.fromEntries(Object.entries(overrides).flatMap(([date, configs]) => {
      if (!Array.isArray(configs) || date < startsAt.slice(0, 10) || date > endsAt.slice(0, 10)) return [];
      const order = configs.findIndex(config => config.itemId === plan.id);
      return [[date, order < 0 ? null : { displayOrder: order + 1, durationSeconds: configs[order].durationSeconds }]];
    }));
    return [{ id: plan.id, projectId: plan.projectId, activityId, name: plan.name, startsAt, endsAt, displayOrder: plan.displayOrder, durationSeconds: plan.durationSeconds, days, activity }];
  });
  if (JSON.stringify(readRecords()) === JSON.stringify(records)) return;
  const encoded = encodeURIComponent(JSON.stringify(records));
  const chunks = encoded.match(/.{1,3000}/g) || [""];
  if (chunks.length > 20) throw new Error("活动推荐超过本地预览容量");
  const revision = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const previous = cookieValue(`${cookiePrefix}_manifest`);
  const keys = chunks.map((_, index) => `${cookiePrefix}_${revision}_${index}`);
  const set = (name, value, age) => { document.cookie = `${name}=${value}; path=/; max-age=${age}; samesite=lax`; };
  keys.forEach((key, index) => set(key, chunks[index], 2592000));
  if (keys.some((key, index) => cookieValue(key) !== chunks[index])) {
    keys.forEach(key => set(key, "", 0));
    throw new Error("无法保存活动推荐预览");
  }
  const manifest = `${revision}:${chunks.length}`;
  set(`${cookiePrefix}_manifest`, manifest, 2592000);
  if (cookieValue(`${cookiePrefix}_manifest`) !== manifest) {
    keys.forEach(key => set(key, "", 0));
    throw new Error("无法切换活动推荐预览");
  }
  if (previous) {
    const [oldRevision, oldLength] = previous.split(":");
    for (let index = 0; index < Math.min(Number(oldLength) || 0, 20); index++) set(`${cookiePrefix}_${oldRevision}_${index}`, "", 0);
  }
  window.dispatchEvent(new Event(changeEvent));
}

export function readSharedCommunityActivityRecommendations(projectId, now = new Date()) {
  if (!canAccessBrowser() || !projectId || !Number.isFinite(now?.getTime())) return [];
  const minute = communityActivityRecommendationNow(now);
  const date = minute.slice(0, 10);
  return readRecords().filter(row => row.projectId === projectId && row.activityId === row.activity?.id
    && row.startsAt <= minute && minute <= row.endsAt
    && row.days?.[date] !== null && isCommunityActivityRecommendationSource(row.activity, projectId, minute))
    .map(row => ({ ...row, ...(row.days?.[date] || {}) }));
}

export function subscribeSharedCommunityActivityRecommendations(listener) {
  if (!canAccessBrowser()) return () => {};
  let revision = cookieValue(`${cookiePrefix}_manifest`);
  const notify = () => {
    const next = cookieValue(`${cookiePrefix}_manifest`);
    if (next === revision) return;
    revision = next;
    listener();
  };
  const timer = window.setInterval(notify, 1000);
  window.addEventListener(changeEvent, notify);
  return () => { window.clearInterval(timer); window.removeEventListener(changeEvent, notify); };
}

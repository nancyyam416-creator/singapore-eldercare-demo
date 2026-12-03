const cookieByTarget = {
  family: "u2g-family-app-update-demo-v1",
  elder: "u2g-elder-app-update-v1",
  u2care: "u2g-app-update-u2care-generic",
};
export const familyAppUpdateVersionPattern = /^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/;
export const familyAppUpdateNotesLimit = 160;
export const appUpdateTitleLimit = 60;
export const appUpdatePlatforms = { android: "Android", ios: "iOS" };
export const appUpdateBrands = { huawei: "华为", xiaomi: "小米", samsung: "三星", honor: "荣耀", oppo: "OPPO", vivo: "vivo", other: "其他" };
export const appUpdateScopeLabel = scope => scope === "ios" ? "iOS" : appUpdateBrands[scope];
export const appUpdateScopeKeys = value => value.platform === "ios" ? ["ios"] : value.platform === "android"
  ? [...new Set((value.brands || []).filter(brand => Object.hasOwn(appUpdateBrands, brand)))] : [];

export function compareAppUpdateVersions(left, right) {
  const first = left.split(".").map(Number);
  const second = right.split(".").map(Number);
  return first[0] - second[0] || first[1] - second[1] || first[2] - second[2];
}

function readMinimumVersion(value) {
  const minimum = value.minimumSupportedVersion;
  return typeof minimum === "string" && familyAppUpdateVersionPattern.test(minimum)
    && compareAppUpdateVersions(minimum, value.version) <= 0 ? minimum : null;
}

function readCookie(key) {
  if (typeof document === "undefined") return null;
  try {
    const entry = document.cookie.split(";").map(item => item.trim()).find(item => item.startsWith(`${key}=`));
    return entry ? JSON.parse(decodeURIComponent(entry.slice(key.length + 1))) : null;
  } catch {
    return null;
  }
}

function writeCookie(key, value) {
  const encoded = value ? encodeURIComponent(JSON.stringify(value)) : "";
  document.cookie = `${key}=${encoded}; Path=/; SameSite=Lax; Max-Age=${value ? 2592000 : 0}`;
  if (JSON.stringify(readCookie(key)) !== JSON.stringify(value)) {
    throw new Error("无法保存更新状态，请检查浏览器是否允许本站存储后重试。");
  }
}

const metadataKey = (targetId, id) => `u2g-app-update-${targetId}-${id}`;
const scopeMapKey = targetId => `u2g-app-update-scopes-${targetId}`;
const terminationKey = id => `u2g-app-update-terminated:${id}`;
export const isAppUpdateTerminated = record => Boolean(record && (["terminated", "stopped", "superseded"].includes(record.publicationState)
  || (record.sampleState === "inactive" && !record.publicationState)
  || (typeof localStorage !== "undefined" && localStorage.getItem(terminationKey(record.id)) === "1")));
const readScopeMap = targetId => {
  const stored = readCookie(scopeMapKey(targetId));
  return Object.fromEntries(["legacy", "ios", ...Object.keys(appUpdateBrands)].filter(scope => typeof stored?.[scope] === "string"
    && /^[\w-]+$/.test(stored[scope])).map(scope => [scope, stored[scope]]));
};
function normalizeMetadata(value) {
  if (!value || typeof value.id !== "string" || typeof value.version !== "string" || !familyAppUpdateVersionPattern.test(value.version)
    || typeof value.notes !== "string" || !value.notes.trim() || value.notes.length > familyAppUpdateNotesLimit) return null;
  const platform = Object.hasOwn(appUpdatePlatforms, value.platform) ? value.platform : null;
  return { id: value.id, version: value.version, title: typeof value.title === "string" ? value.title : "",
    platform, brands: platform === "android" ? appUpdateScopeKeys({ platform, brands: Array.isArray(value.brands) ? value.brands : [] }) : [],
    notes: value.notes, strategy: value.strategy === "required" ? "required" : "optional", minimumSupportedVersion: readMinimumVersion(value),
    ...(value.sampleBaseline || value.acceptanceOnly === true ? { acceptanceOnly: true } : {}) };
}

export function readActiveAppUpdate(targetId) {
  return Object.hasOwn(cookieByTarget, targetId) ? normalizeMetadata(readCookie(cookieByTarget[targetId])) : null;
}

export function readActiveAppUpdateScopes(targetId) {
  return Object.fromEntries(Object.entries(readScopeMap(targetId)).map(([scope, id]) => [scope, normalizeMetadata(readCookie(metadataKey(targetId, id)))])
    .filter(([scope, value]) => value && appUpdateScopeKeys(value).includes(scope)));
}

const oldScopeRecord = (targetId, scope) => readActiveAppUpdateScopes(targetId)[scope] || (!scope || scope === "legacy" ? readActiveAppUpdate(targetId) : null);
function compatibleOldScope(scope) {
  const old = ["family", "elder"].map(target => oldScopeRecord(target, scope)).filter(Boolean);
  if (!old.length) return null;
  const [first, second] = old;
  if (!second) return first.strategy === "optional" && !first.minimumSupportedVersion ? first : null;
  const equivalent = ["version", "title", "platform", "notes", "strategy", "minimumSupportedVersion"].every(key => first[key] === second[key]);
  return equivalent ? first : null;
}

export function readU2CareActiveScopes() {
  const routes = readScopeMap("u2care");
  const published = readActiveAppUpdateScopes("u2care");
  const legacy = readActiveAppUpdate("u2care") || (!Object.hasOwn(routes, "legacy") ? compatibleOldScope("legacy") : null);
  return Object.fromEntries(["legacy", "ios", ...Object.keys(appUpdateBrands)].map(scope => [scope, scope === "legacy" ? legacy
    : published[scope] || (!Object.hasOwn(routes, scope) ? compatibleOldScope(scope) : null)]));
}

export function readU2CareLegacyCandidateIds() {
  const routes = readScopeMap("u2care");
  return new Set(["legacy", "ios", ...Object.keys(appUpdateBrands)].filter(scope => !Object.hasOwn(routes, scope))
    .flatMap(scope => ["family", "elder"].map(target => oldScopeRecord(target, scope))).filter(Boolean).map(update => update.id));
}

function readDeviceScope() {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const context = window.u2gAppUpdateDevice || (params.has("acceptance") ? { platform: params.get("updatePlatform"), brand: params.get("updateBrand") } : null);
  if (context?.platform === "ios") return "ios";
  if (context?.platform === "android" && Object.hasOwn(appUpdateBrands, context.brand)) return context.brand;
  return null;
}

export function readAvailableAppUpdate(targetId, currentVersion) {
  if (!Object.hasOwn(cookieByTarget, targetId)) return null;
  const scope = readDeviceScope();
  const active = readU2CareActiveScopes();
  const oldScopePending = scope && ["family", "elder"].some(target => oldScopeRecord(target, scope));
  const scopeStopped = scope && readScopeMap("u2care")[scope] === "-";
  const isAcceptance = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("acceptance");
  const update = [scope && active[scope], readActiveAppUpdate("u2care"), !oldScopePending && !scopeStopped ? active.legacy : null]
    .find(candidate => candidate && (!candidate.acceptanceOnly || isAcceptance));
  if (!update || typeof currentVersion !== "string" || !familyAppUpdateVersionPattern.test(currentVersion)
    || compareAppUpdateVersions(currentVersion, update.version) >= 0) return null;
  return update.strategy === "optional" && update.minimumSupportedVersion
    && compareAppUpdateVersions(currentVersion, update.minimumSupportedVersion) < 0
    ? { ...update, strategy: "required" } : update;
}

export function writeActiveAppUpdate(targetId, value) {
  if (!Object.hasOwn(cookieByTarget, targetId)) throw new Error("请选择有效的目标端。");
  if (isAppUpdateTerminated(value)) throw new Error("此版本已终止，不可再次发布。");
  const metadata = normalizeMetadata(value);
  if (value && (!metadata || (value.platform && !appUpdateScopeKeys(metadata).length))) throw new Error("发布范围或版本信息无效。");
  if (!metadata?.platform) {
    writeCookie(cookieByTarget[targetId], metadata);
    if (targetId === "u2care") writeCookie(scopeMapKey(targetId), { ...readScopeMap(targetId), legacy: "-" });
    return;
  }
  const previous = readScopeMap(targetId);
  const next = { ...previous };
  for (const scope of appUpdateScopeKeys(metadata)) next[scope] = metadata.id;
  const key = metadataKey(targetId, metadata.id);
  writeCookie(key, metadata);
  try {
    writeCookie(scopeMapKey(targetId), next);
  } catch (failure) {
    if (!Object.values(previous).includes(metadata.id)) writeCookie(key, null);
    throw failure;
  }
  for (const id of new Set(Object.values(previous))) if (id !== "-" && !Object.values(next).includes(id)) {
    try { writeCookie(metadataKey(targetId, id), null); } catch { /* The published scope map already excludes this metadata. */ }
  }
}

export function terminateActiveAppUpdate(targetId, record) {
  if (!Object.hasOwn(cookieByTarget, targetId) || !record?.id) throw new Error("无法识别要终止的版本。");
  const recorded = localStorage.getItem(terminationKey(record.id)) === "1";
  const current = targetId === "u2care" ? Object.values(readU2CareActiveScopes()) : [readActiveAppUpdate(targetId), ...Object.values(readActiveAppUpdateScopes(targetId))];
  if (recorded && !current.some(item => item?.id === record.id)) return;
  localStorage.setItem(terminationKey(record.id), "1");
  if (current.some(item => item?.id === record.id)) stopActiveAppUpdate(targetId, record);
}

export function stopActiveAppUpdate(targetId, record) {
  if (!Object.hasOwn(cookieByTarget, targetId)) throw new Error("请选择有效的目标端。");
  if (targetId === "u2care") {
    const current = readU2CareActiveScopes();
    const keys = record.platform ? appUpdateScopeKeys(record) : ["legacy"];
    const next = { ...readScopeMap(targetId) };
    for (const scope of keys) if (current[scope]?.id === record.id) next[scope] = "-";
    writeCookie(scopeMapKey(targetId), next);
    if (record.platform) writeCookie(metadataKey(targetId, record.id), null);
    else if (readActiveAppUpdate(targetId)?.id === record.id) writeCookie(cookieByTarget[targetId], null);
    return;
  }
  if (!record.platform) {
    if (readActiveAppUpdate(targetId)?.id === record.id) writeActiveAppUpdate(targetId, null);
    return;
  }
  const next = Object.fromEntries(Object.entries(readScopeMap(targetId)).filter(([, id]) => id !== record.id));
  writeCookie(scopeMapKey(targetId), next);
  writeCookie(metadataKey(targetId, record.id), null);
}

export function activateU2CareSampleIfVacant(record) {
  const scopes = appUpdateScopeKeys(record);
  if (isAppUpdateTerminated(record) || !scopes.length || record.strategy !== "optional" || record.minimumSupportedVersion !== "0.0.0") return false;
  const routes = readScopeMap("u2care");
  if (readActiveAppUpdate("u2care") || ["family", "elder"].some(target => readActiveAppUpdate(target))
    || scopes.some(scope => Object.hasOwn(routes, scope) || ["family", "elder"].some(target => oldScopeRecord(target, scope)))) return false;
  writeActiveAppUpdate("u2care", record);
  return true;
}

export const readActiveFamilyAppUpdate = () => readActiveAppUpdate("family");
export const writeActiveFamilyAppUpdate = value => writeActiveAppUpdate("family", value);

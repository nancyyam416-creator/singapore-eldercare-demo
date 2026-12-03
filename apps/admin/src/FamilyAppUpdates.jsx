import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, FileArchive, Plus, RefreshCw, Search } from "lucide-react";
import { AdminConfirm, AdminDrawer } from "./AdminOverlay";
import { AdminTooltip } from "./AdminTooltip";
import UpdateAttachmentUpload from "./UpdateAttachmentUpload";
import { activateU2CareSampleIfVacant, appUpdateBrands, appUpdatePlatforms, appUpdateScopeKeys, appUpdateScopeLabel, appUpdateTitleLimit, compareAppUpdateVersions, familyAppUpdateNotesLimit, familyAppUpdateVersionPattern, isAppUpdateTerminated, readU2CareActiveScopes, terminateActiveAppUpdate, writeActiveAppUpdate } from "../../产品理解/90 原型与Mock素材/mock/子女端更新演示共享.js";
import { appUpdateBaselineId, appUpdateHistoryBaselineId, createAppUpdateAcceptanceRecords, createAppUpdateHistorySupplement } from "./app-update-acceptance-baseline";
import "./family-app-updates.css";

const store = "versions";
const baselineStore = "acceptanceBaselines";
const fileLimit = 20 * 1024 * 1024;
const appId = "u2care";
const strategies = { optional: "暂缓更新", required: "强制更新" };
const publicationLabels = { published: "已发布", terminated: "已终止" };
const terminationLabels = { covered: "发布范围已被新版全部覆盖", manual: "人工终止" };
const initialFilters = { query: "", platform: "", strategy: "", status: "" };
const createDraft = () => ({ strategy: "optional", version: "", title: "", platform: "", brands: [], minimumSupportedVersion: "", notes: "", file: null });
const readActiveVersions = readU2CareActiveScopes;
const activeScopes = (record, current) => (record.platform ? appUpdateScopeKeys(record) : ["legacy"])
  .filter(scope => current[scope]?.id === record.id);
const formatScope = row => row.platform === "android" ? `Android · ${appUpdateScopeKeys(row).map(appUpdateScopeLabel).join("、")}` : row.platform === "ios" ? "iOS" : "历史版本 · 未限定终端";
const versionKeys = row => (row.platform ? appUpdateScopeKeys(row) : ["legacy"]).map(scope => `${scope}:${row.version}`);
const scopeLabel = scope => scope === "legacy" ? "历史通用范围" : appUpdateScopeLabel(scope);
const formatFileSize = size => typeof size !== "number" ? "—" : size < 1024 ? `${size} B` : size < 1024 ** 2 ? `${(size / 1024).toFixed(1)} KB` : `${(size / 1024 ** 2).toFixed(1)} MB`;

function publicationInfo(row, active) {
  const scopes = activeScopes(row, active);
  const enabled = scopes.length > 0;
  const partial = enabled && Boolean(row.platform) && scopes.length < appUpdateScopeKeys(row).length;
  const terminated = !enabled && isAppUpdateTerminated(row);
  const configuredScopes = appUpdateScopeKeys(row);
  const replaced = row.publicationState === "superseded" || (row.publicationState === "published" && !enabled
    && configuredScopes.length > 0 && configuredScopes.every(scope => active[scope] && active[scope].id !== row.id));
  const status = enabled ? "published" : terminated || replaced ? "terminated" : null;
  return { scopes, enabled, partial, status, label: publicationLabels[status], reason: row.terminationReason || (replaced ? "covered" : null) };
}

function UpdateVersionDetail({ row, active, onClose }) {
  const status = publicationInfo(row, active);
  return <AdminDrawer title="更新版本详情" className="tablet-ota-drawer family-app-update-drawer app-update-detail-drawer" onClose={onClose} footer={<button type="button" className="secondary-button" onClick={onClose}>关闭</button>}>
    <div className="app-update-detail">
      <section className="app-update-detail-summary" aria-label="版本摘要">
        <div><small>U2Care App</small><h3>{row.title || "未填写标题"}</h3><span>{row.version ? `V${row.version}` : "—"}</span></div>
        <span className={`status-tag ${status.enabled ? "success" : "neutral"}`}>{status.label}</span>
      </section>
      <section className="form-section"><h3>发布范围</h3><dl className="app-update-detail-fields">
        <div><dt>发布终端</dt><dd>{appUpdatePlatforms[row.platform] || "未限定（历史版本）"}</dd></div>
        {row.platform === "android" && <div><dt>应用类型</dt><dd>{appUpdateScopeKeys(row).map(appUpdateScopeLabel).join("、") || "—"}</dd></div>}
      </dl></section>
      <section className="form-section"><h3>更新策略</h3><dl className="app-update-detail-fields">
        <div><dt>策略类型</dt><dd>{strategies[row.strategy] || "—"}</dd></div>
        {row.strategy === "optional" && <div><dt>最低可用版本</dt><dd>{row.minimumSupportedVersion ? `V${row.minimumSupportedVersion}` : "—"}</dd></div>}
        <div className="app-update-full"><dt>当前已发布范围</dt><dd>{status.scopes.map(scopeLabel).join("、") || "—"}</dd></div>
        {status.status === "terminated" && <div className="app-update-full"><dt>终止原因</dt><dd>{terminationLabels[status.reason] || "—"}</dd></div>}
      </dl></section>
      <section className="form-section"><h3>更新附件</h3><div className="ota-file-picker app-update-detail-attachment">
        <div><FileArchive size={22} aria-hidden="true"/><span><b>{row.fileName || "—"}</b><small>{formatFileSize(row.file?.size)}</small></span></div>
      </div></section>
      <section className="form-section"><h3>更新说明</h3><p className="app-update-detail-notes">{row.notes?.trim() ? row.notes : "—"}</p></section>
    </div>
  </AdminDrawer>;
}

async function withVersions(mode, action, includeBaseline = false) {
  const database = await new Promise((resolve, reject) => {
    const request = indexedDB.open("u2g-family-app-update-demo", 6);
    request.onupgradeneeded = event => {
      const versions = request.result.objectStoreNames.contains(store)
        ? request.transaction.objectStore(store) : request.result.createObjectStore(store, { keyPath: "id" });
      if (!request.result.objectStoreNames.contains(baselineStore)) request.result.createObjectStore(baselineStore, { keyPath: "id" });
      if (versions.indexNames.contains("version")) versions.deleteIndex("version");
      if (versions.indexNames.contains("targetVersion")) versions.deleteIndex("targetVersion");
      if (versions.indexNames.contains("scopeVersion")) versions.deleteIndex("scopeVersion");
      const migration = versions.openCursor();
      migration.onsuccess = () => {
        const cursor = migration.result;
        if (!cursor) return;
        const current = cursor.value;
        if (event.oldVersion < 4 || current.publicationState === "stopped" || (current.sampleState === "inactive" && !current.publicationState)) {
          const row = { ...current, strategy: current.strategy || "optional" };
          if (row.publicationState === "stopped" || (row.sampleState === "inactive" && !row.publicationState)) {
            row.publicationState = "terminated";
            row.terminationReason = "manual";
          }
          cursor.update({ ...row, versionKeys: versionKeys(row) });
        }
        cursor.continue();
      };
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("请关闭旧版后台标签页后重试。"));
  });
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(includeBaseline ? [store, baselineStore] : store, mode);
      const request = action(transaction.objectStore(store), includeBaseline ? transaction.objectStore(baselineStore) : null);
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(request.error || transaction.error);
    });
  } finally {
    database.close();
  }
}

async function savePublicationState(id, publicationState, terminationReason) {
  return withVersions("readwrite", versions => {
    const lookup = versions.get(id);
    lookup.onsuccess = () => { if (lookup.result) versions.put({ ...lookup.result, publicationState, ...(terminationReason ? { terminationReason } : {}) }); };
    return lookup;
  });
}

const publicationLock = action => navigator.locks ? navigator.locks.request("u2care-publish-release", action) : action();
const hasConflictingVersion = (row, records) => {
  const keys = versionKeys(row);
  const activeIds = new Set(Object.values(readActiveVersions()).map(item => item?.id));
  return records.some(previous => previous.id !== row.id
    && (previous.publicationState !== "pendingPublish" || activeIds.has(previous.id))
    && versionKeys(previous).some(key => keys.includes(key)));
};

async function publishNewVersion(row, expectedReplacements) {
  // Commit the local attachment before changing the effective release. Pending rows are never shown unless published.
  const current = readActiveVersions();
  const replacements = appUpdateScopeKeys(row).map(scope => current[scope]?.id || null);
  if (replacements.join() !== expectedReplacements.join()) throw new Error("发布范围内的版本已变化，请取消并重新确认。");
  let duplicate = false;
  await withVersions("readwrite", versions => {
    const lookup = versions.getAll();
    lookup.onsuccess = () => {
      const sameId = lookup.result.find(item => item.id === row.id);
      duplicate = Boolean(sameId && sameId.publicationState !== "pendingPublish") || hasConflictingVersion(row, lookup.result);
      if (!duplicate) versions.put({ ...row, publicationState: "pendingPublish", versionKeys: versionKeys(row) });
    };
    return lookup;
  });
  if (duplicate) throw new Error("该发布终端和品牌范围已有相同版本号。");
  try {
    const ready = readActiveVersions();
    if (appUpdateScopeKeys(row).map(scope => ready[scope]?.id || null).join() !== expectedReplacements.join()) {
      throw new Error("发布范围内的版本已变化，请取消并重新确认。");
    }
    writeActiveAppUpdate(appId, row);
  } catch (failure) {
    await withVersions("readwrite", versions => versions.delete(row.id)).catch(() => {});
    throw failure;
  }
  // Release is already effective. A bookkeeping error cannot roll it back to a different version.
  const remainingIds = new Set(Object.values(readActiveVersions()).map(item => item?.id));
  try {
    await savePublicationState(row.id, "published");
    for (const id of new Set(replacements.filter(Boolean))) {
      if (!remainingIds.has(id)) {
        terminateActiveAppUpdate(appId, { id });
        await savePublicationState(id, "terminated", "covered");
      }
    }
    return true;
  } catch {
    return false;
  }
}

async function ensureAcceptanceBaseline() {
  let pending = [];
  const seedRecords = createAppUpdateAcceptanceRecords();
  await withVersions("readwrite", (versions, baselines) => {
    const marker = baselines.get(appUpdateBaselineId);
    marker.onsuccess = () => {
      if (marker.result) {
        pending = marker.result.pending;
        return;
      }
      const request = versions.getAll();
      request.onsuccess = () => {
        const occupied = new Set(request.result.flatMap(versionKeys));
        const existingIds = new Set(request.result.map(row => row.id));
        for (const row of seedRecords) {
          const keys = versionKeys(row);
          if (existingIds.has(row.id) || keys.some(key => occupied.has(key))) continue;
          versions.add(row);
          keys.forEach(key => occupied.add(key));
          if (row.sampleState === "active") pending.push(row.id);
        }
        baselines.add({ id: appUpdateBaselineId, pending });
      };
    };
    return marker;
  }, true);
  if (!pending.length) return;
  for (const id of pending) {
    const current = await withVersions("readonly", versions => versions.get(id));
    const original = seedRecords.find(row => row.id === id);
    if (current?.file && original && ["sampleBaseline", "sampleState", "title", "notes", "version", "platform", "strategy", "minimumSupportedVersion"]
      .every(field => original[field] === current[field]) && versionKeys(original).join() === versionKeys(current).join()) {
      if (activateU2CareSampleIfVacant(current)) await savePublicationState(id, "published");
    }
  }
  await withVersions("readwrite", (_versions, baselines) => baselines.put({ id: appUpdateBaselineId, pending: [] }), true);
}

async function ensureAcceptanceHistorySupplement() {
  await withVersions("readwrite", (versions, baselines) => {
    const marker = baselines.get(appUpdateHistoryBaselineId);
    marker.onsuccess = () => {
      if (marker.result) return;
      const lookup = versions.getAll();
      lookup.onsuccess = () => {
        const records = new Map(lookup.result.map(row => [row.id, row]));
        const occupied = new Set(lookup.result.flatMap(versionKeys));
        for (const { record, legacy } of createAppUpdateHistorySupplement()) {
          const previous = records.get(legacy.id);
          const keys = versionKeys(record);
          if (previous?.sampleBaseline !== appUpdateBaselineId || previous.sampleState !== "draft" || previous.publicationState
            || previous.version !== legacy.version || records.has(record.id) || keys.some(key => occupied.has(key))) continue;
          versions.add(record);
          keys.forEach(key => occupied.add(key));
        }
        baselines.add({ id: appUpdateHistoryBaselineId });
      };
    };
    return marker;
  }, true);
}

export function FamilyAppUpdatesPage({ seedAcceptance = false }) {
  const [rows, setRows] = useState([]);
  const [active, setActive] = useState(readActiveVersions);
  const [loadError, setLoadError] = useState("");
  const [baselineError, setBaselineError] = useState("");
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [detail, setDetail] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [fileError, setFileError] = useState("");
  const [message, setMessage] = useState("");
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const refresh = async () => {
    setLoading(true);
    setLoadError("");
    setBaselineError("");
    try {
      const result = await publicationLock(async () => {
        if (seedAcceptance) {
          try { await ensureAcceptanceBaseline(); await ensureAcceptanceHistorySupplement(); }
          catch { setBaselineError("部分验收版本未能初始化，可重试。已有版本和发布状态保持不变。"); }
        }
        const stored = await withVersions("readonly", versions => versions.getAll());
        const current = readActiveVersions();
        const result = [];
        for (const row of stored) {
          const status = publicationInfo(row, current);
          if (isAppUpdateTerminated(row) || status.status === "terminated") {
            const terminationReason = status.reason || (row.publicationState === "stopped" ? "manual" : undefined);
            terminateActiveAppUpdate(appId, row);
            if (row.publicationState !== "terminated") await savePublicationState(row.id, "terminated", terminationReason);
            result.push({ ...row, publicationState: "terminated", terminationReason });
          } else if (status.enabled) {
            // Recover metadata bookkeeping if the previous tab closed after activating its scopes.
            if (row.publicationState === "pendingPublish") await savePublicationState(row.id, "published");
            result.push(row);
          }
        }
        return result;
      });
      setRows(result.filter(row => seedAcceptance || !row.sampleBaseline).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setActive(readActiveVersions());
    } catch {
      setLoadError("无法读取本地版本，请检查浏览器存储后重试。");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void refresh(); }, [seedAcceptance]);
  const chooseFile = file => {
    setFileError(file && (!/\.zip$/i.test(file.name) || !file.size || file.size > fileLimit) ? "请选择非空 ZIP 文件，大小不得超过 20 MB。" : "");
    setDraft(current => ({ ...current, file }));
  };
  const updateField = (key, value) => {
    setDraft(current => ({ ...current, [key]: value, ...(key === "platform" && value !== "android" ? { brands: [] } : {}) }));
    setFieldErrors(current => ({ ...current, [key]: "", ...(key === "strategy" || key === "version" ? { minimumSupportedVersion: "" } : {}), ...(key === "platform" ? { brands: "" } : {}) }));
  };
  const reviewPublication = async event => {
    event.preventDefault();
    if (saving) return;
    const { file, strategy, platform } = draft;
    const title = draft.title.trim();
    const brands = platform === "android" ? appUpdateScopeKeys(draft) : [];
    const version = draft.version.trim();
    const minimumSupportedVersion = strategy === "optional" ? draft.minimumSupportedVersion.trim() : null;
    const notes = draft.notes.trim();
    if (!Object.hasOwn(strategies, strategy)) return setError("请选择有效的更新策略。");
    const invalid = {};
    if (!title || title.length > appUpdateTitleLimit) invalid.title = "请填写版本标题，最多 60 字。";
    if (!Object.hasOwn(appUpdatePlatforms, platform)) invalid.platform = "请选择发布终端。";
    if (platform === "android" && !brands.length) invalid.brands = "请至少选择一个 Android 品牌。";
    if (!familyAppUpdateVersionPattern.test(version)) invalid.version = "请输入三段数字版本号，例如 0.0.2。";
    if (strategy === "optional") {
      if (!familyAppUpdateVersionPattern.test(minimumSupportedVersion)) invalid.minimumSupportedVersion = "请输入三段数字的最低可用版本。";
      else if (!invalid.version && compareAppUpdateVersions(minimumSupportedVersion, version) > 0) invalid.minimumSupportedVersion = "最低可用版本不能高于目标版本。";
    }
    if (!notes || notes.length > familyAppUpdateNotesLimit) invalid.notes = "请填写更新说明，最多 160 字。";
    const invalidFile = !file || !/\.zip$/i.test(file.name) || !file.size || file.size > fileLimit;
    setFieldErrors(invalid);
    setFileError(invalidFile ? "请选择非空 ZIP 文件，大小不得超过 20 MB。" : "");
    if (invalidFile || Object.keys(invalid).length) return;
    setSaving(true);
    setError("");
    try {
      const signature = new Uint8Array(await file.slice(0, 4).arrayBuffer());
      const zip = signature[0] === 80 && signature[1] === 75 && ((signature[2] === 3 && signature[3] === 4) || (signature[2] === 5 && signature[3] === 6));
      if (!zip) return setFileError("文件不是有效的 ZIP 附件，请重新选择。");
      const row = { id: crypto.randomUUID(), title, platform, brands, strategy, version, minimumSupportedVersion, notes, file, fileName: file.name, createdAt: new Date().toISOString() };
      const records = await withVersions("readonly", versions => versions.getAll());
      if (hasConflictingVersion(row, records)) return setFieldErrors({ version: "该发布终端和品牌范围已有相同版本号。" });
      confirmChange(row, true);
    } catch (failure) {
      setError("无法校验发布版本，请检查浏览器存储后重试；已保留填写内容。");
    } finally {
      setSaving(false);
    }
  };
  const changeStatus = async () => {
    const { row, enable } = confirmation;
    let operationError;
    let recorded = true;
    try {
      if (enable) {
        recorded = await publicationLock(() => publishNewVersion(row, confirmation.replacements));
      } else await publicationLock(() => withVersions("readwrite", versions => {
        const lookup = versions.get(row.id);
        lookup.onsuccess = () => {
          try {
            const saved = lookup.result;
            if (!saved) throw new Error("找不到本地版本记录，请刷新后重试。");
            terminateActiveAppUpdate(appId, saved);
            versions.put({ ...saved, publicationState: "terminated", terminationReason: "manual" });
          } catch (failure) {
            operationError = failure;
            versions.transaction.abort();
          }
        };
        return lookup;
      }));
    } catch (failure) {
      const reason = operationError || failure;
      throw new Error(`${enable ? "发布失败" : "终止发布失败"}：${reason instanceof Error ? reason.message : "请重试。"}`);
    }
    setConfirmation(null);
    if (enable) setDraft(null);
    setMessage(`U2Care App V${row.version} ${enable ? "已发布" : "已终止"}${recorded ? "。" : "，但未能保存本地状态记录。"}`);
    await refresh();
  };
  const closeDraft = () => { if (!saving) setDraft(null); };
  const confirmChange = (row, enable) => {
    const current = readActiveVersions();
    const replacements = appUpdateScopeKeys(row).map(scope => current[scope]?.id || null);
    const replace = (row.platform ? appUpdateScopeKeys(row) : ["legacy"]).flatMap(scope => {
      const existing = current[scope];
      return existing && existing.id !== row.id ? [`${scope === "legacy" ? "历史通用范围" : appUpdateScopeLabel(scope)}：替换 V${existing.version}`] : [];
    });
    setMessage("");
    setConfirmation({ row, enable, replace, replacements, stopping: activeScopes(row, current) });
  };
  const stoppingRange = confirmation?.stopping.length
    ? confirmation.row.platform === "android"
      ? `Android · ${confirmation.stopping.map(scopeLabel).join("、")}`
      : confirmation.stopping.map(scopeLabel).join("、")
    : "无仍在发布的范围";
  const visibleRows = rows.filter(row => publicationInfo(row, active).label);
  const keyword = filters.query.toLowerCase();
  const matchingRows = visibleRows.filter(row =>
    (!keyword || [row.title, `V${row.version}`].some(value => value?.toLowerCase().includes(keyword)))
    && (!filters.platform || row.platform === filters.platform)
    && (!filters.strategy || row.strategy === filters.strategy)
    && (!filters.status || publicationInfo(row, active).status === filters.status));
  const totalPages = Math.max(1, Math.ceil(matchingRows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = matchingRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  useEffect(() => {
    if (!loading && !loadError && page > totalPages) setPage(totalPages);
  }, [loading, loadError, page, totalPages]);
  const updateFilter = (key, value) => setDraftFilters(current => ({ ...current, [key]: value }));
  const applyFilters = event => {
    event.preventDefault();
    setFilters({ ...draftFilters, query: draftFilters.query.trim() });
    setPage(1);
  };
  const resetFilters = () => {
    setDraftFilters(initialFilters);
    setFilters(initialFilters);
    setPage(1);
  };
  return <>
    <div className="page-heading"><div><h1>App 更新管理</h1><p>管理 U2Care App 的 Android 和 iOS 版本及更新策略。</p></div><button type="button" className="primary-button" disabled={loading || Boolean(loadError)} onClick={() => { setError(""); setFileError(""); setFieldErrors({}); setDraft(createDraft()); }}><Plus size={16}/>新增更新</button></div>
    {message && <p className="assist-text" role="status">{message}</p>}
    {baselineError && <div className="assist-text" role="alert">{baselineError} <button type="button" className="table-action" onClick={refresh}>重试初始化</button></div>}
    <section className="panel management-panel app-update-list">
      <form className="filters app-update-filters" onSubmit={applyFilters}>
        <label><span>关键字</span><div className="input-wrap"><Search size={16} aria-hidden="true"/><input value={draftFilters.query} onChange={event => updateFilter("query", event.target.value)} placeholder="版本标题或版本号"/></div></label>
        {[
          ["platform", "发布终端", "全部终端", appUpdatePlatforms],
          ["strategy", "更新策略", "全部策略", strategies],
          ["status", "状态", "全部状态", publicationLabels],
        ].map(([key, name, all, options]) => <label key={key}><span id={`app-update-filter-${key}`}>{name}</span><select aria-labelledby={`app-update-filter-${key}`} className="select-control filter-select" value={draftFilters[key]} onChange={event => updateFilter(key, event.target.value)}>
          <option value="">{all}</option>{Object.entries(options).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>)}
        <div className="filter-actions"><button type="submit" className="primary-button"><Search size={15}/>查询</button><button type="button" className="secondary-button" onClick={resetFilters}><RefreshCw size={15}/>重置</button></div>
      </form>
      <div className="table-scroll"><table className="app-update-table"><thead><tr><th>版本标题 / 版本号</th><th>发布终端 / 应用类型</th><th>更新策略</th><th>状态</th><th className="sticky-right">操作</th></tr></thead><tbody>
        {!loading && !loadError && pageRows.map(row => {
          const { scopes, enabled, partial, label } = publicationInfo(row, active);
          return <tr key={row.id}><td><div className="stacked-cell"><b>{row.title || "未填写标题"}</b><small>V{row.version}</small></div></td><td>{formatScope(row)}</td><td><div className="stacked-cell"><b>{strategies[row.strategy]}</b>{row.strategy === "optional" && <small>{row.minimumSupportedVersion ? `最低可用 V${row.minimumSupportedVersion}` : "未设置最低可用版本"}</small>}</div></td><td><div className="stacked-cell"><span className={`status-tag ${enabled ? "success" : "neutral"}`}>{label}</span>{partial && <small>仍生效：{scopes.map(appUpdateScopeLabel).join("、")}</small>}</div></td><td className="sticky-right"><button type="button" className="table-action" onClick={() => setDetail(row)}>详情</button>{enabled && <button type="button" className="table-action danger-text" onClick={() => confirmChange(row, false)}>终止发布</button>}</td></tr>;
        })}
        {(loading || loadError || matchingRows.length === 0) && <tr><td colSpan={5}><div className="empty-table-state">{loading ? "正在读取本地版本…" : loadError || (Object.values(filters).some(Boolean) ? "没有符合条件的版本" : "暂无更新版本，可新增并发布。")}{loadError && <button type="button" className="secondary-button" onClick={refresh}>重试</button>}</div></td></tr>}
      </tbody></table></div>
      <div className="pagination"><span role="status">{loading || loadError ? "—" : `共 ${matchingRows.length} 条数据，当前展示 ${pageRows.length} 条`}</span><div>
        <select className="select-button" aria-label="每页条数" value={pageSize} onChange={event => { setPageSize(Number(event.target.value)); setPage(1); }}>
          {[10, 20, 50].map(size => <option key={size} value={size}>{size} 条/页</option>)}
        </select>
        <button type="button" className="page-arrow" aria-label="上一页" disabled={loading || Boolean(loadError) || currentPage <= 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={15}/></button>
        <span className="page-number active" aria-current="page" aria-label={`第 ${currentPage} 页，共 ${totalPages} 页`}>{currentPage}</span>
        <button type="button" className="page-arrow" aria-label="下一页" disabled={loading || Boolean(loadError) || currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}><ChevronRight size={15}/></button>
      </div></div>
    </section>
    {draft && !confirmation && <AdminDrawer title="新增更新版本" className="tablet-ota-drawer family-app-update-drawer" onClose={closeDraft} footer={<><button type="button" className="secondary-button" disabled={saving} onClick={closeDraft}>取消</button><button type="submit" form="family-app-update-form" className="primary-button" disabled={saving}>{saving ? "校验中…" : "发布"}</button></>}>
      <form id="family-app-update-form" onSubmit={reviewPublication} noValidate>
        <section className="form-section"><h3>附件上传</h3><UpdateAttachmentUpload file={draft.file} onChange={chooseFile} disabled={saving} error={fileError}/></section>
        <section className="form-section"><h3>版本信息</h3><div className="app-update-fields"><div className="form-row">
          <label><span>版本标题 *</span><input aria-label="版本标题" placeholder="概括本次更新内容" maxLength={appUpdateTitleLimit} value={draft.title} disabled={saving} aria-invalid={Boolean(fieldErrors.title)} onChange={event => updateField("title", event.target.value)}/>{fieldErrors.title && <small className="field-error" role="alert">{fieldErrors.title}</small>}</label>
          <label><span>版本号 *</span><input placeholder="例如 0.0.2" value={draft.version} disabled={saving} aria-invalid={Boolean(fieldErrors.version)} onChange={event => updateField("version", event.target.value)}/>{fieldErrors.version && <small className="field-error" role="alert">{fieldErrors.version}</small>}</label>
        </div>
          <label><span>更新说明 *</span><textarea rows={3} maxLength={familyAppUpdateNotesLimit} value={draft.notes} disabled={saving} aria-invalid={Boolean(fieldErrors.notes)} onChange={event => updateField("notes", event.target.value)}/>{fieldErrors.notes && <small className="field-error" role="alert">{fieldErrors.notes}</small>}</label>
        </div></section>
        <section className="form-section"><h3>发布范围</h3><div className="app-update-fields">
          <div className="app-update-options" role="group" aria-labelledby="app-update-platform-label"><span id="app-update-platform-label">发布终端 *</span><div className="app-update-choices">{Object.entries(appUpdatePlatforms).map(([id, name]) => <label key={id}><input type="radio" name="release-platform" value={id} checked={draft.platform === id} disabled={saving} onChange={() => updateField("platform", id)}/><span>{name}</span></label>)}</div>{fieldErrors.platform && <small className="field-error" role="alert">{fieldErrors.platform}</small>}</div>
          {draft.platform === "android" && <div className="app-update-options" role="group" aria-labelledby="app-update-brands-label"><div className="admin-field-label"><span id="app-update-brands-label">应用类型 *</span><AdminTooltip label="查看应用类型说明" content="可多选 Android 品牌渠道。「其他」仅匹配明确归为其他渠道的设备。"/></div><div className="app-update-choices">{Object.entries(appUpdateBrands).map(([id, name]) => <label key={id}><input type="checkbox" checked={draft.brands.includes(id)} disabled={saving} onChange={event => updateField("brands", event.target.checked ? [...draft.brands, id] : draft.brands.filter(brand => brand !== id))}/><span>{name}</span></label>)}</div>{fieldErrors.brands && <small className="field-error" role="alert">{fieldErrors.brands}</small>}</div>}
        </div></section>
        <section className="form-section"><h3 id="app-update-strategy-label">更新策略</h3><div className="app-update-fields">
          <div role="group" className="policy-radio-group" aria-labelledby="app-update-strategy-label">{Object.entries(strategies).map(([id, name]) => <label key={id}><input type="radio" name="update-strategy" value={id} aria-label={name} checked={draft.strategy === id} disabled={saving} onChange={() => updateField("strategy", id)}/><span><b>{name}</b><small>{id === "optional" ? "达到最低可用版本的用户可稍后更新。" : "低于目标版本的用户必须先更新。"}</small></span></label>)}</div>
          {draft.strategy === "optional" && <div className="app-update-options"><div className="admin-field-label"><label htmlFor="app-update-minimum">最低可用版本 *</label><AdminTooltip label="查看最低可用版本说明" content="低于此版本须先更新；达到此版本且低于目标版本时，可以稍后更新。"/></div><input id="app-update-minimum" aria-label="最低可用版本" aria-invalid={Boolean(fieldErrors.minimumSupportedVersion)} placeholder="例如 0.0.1" value={draft.minimumSupportedVersion} disabled={saving} onChange={event => updateField("minimumSupportedVersion", event.target.value)}/>{fieldErrors.minimumSupportedVersion && <small className="field-error" role="alert">{fieldErrors.minimumSupportedVersion}</small>}</div>}
        </div></section>
        {error && <p className="confirm-error" role="alert">{error}</p>}
      </form>
    </AdminDrawer>}
    {detail && <UpdateVersionDetail row={detail} active={active} onClose={() => setDetail(null)}/>}
    {confirmation && <AdminConfirm title={confirmation.enable ? "发布版本？" : "终止发布？"} danger={!confirmation.enable || confirmation.row.strategy === "required" || Boolean(confirmation.row.minimumSupportedVersion)}
      description={confirmation.enable
        ? `${confirmation.row.title || "历史版本"} · U2Care App · V${confirmation.row.version} · ${formatScope(confirmation.row)} · ${strategies[confirmation.row.strategy]}`
        : `${confirmation.row.title || "历史版本"} · V${confirmation.row.version}。终止范围：${stoppingRange}。`}
      impacts={confirmation.enable ? [confirmation.row.strategy === "required" ? "发布后，低于目标版本的用户需完成更新才能继续使用。" : confirmation.row.minimumSupportedVersion ? `发布后，低于 V${confirmation.row.minimumSupportedVersion} 的用户须先更新；达到该版本且低于目标版本的用户可稍后更新。` : "发布后，低于目标版本的用户可以稍后更新。", ...confirmation.replace, confirmation.row.platform ? "只替换重叠范围内已发布的版本，其他终端和品牌保持不变。" : "此历史版本未限定终端，将作为通用版本发布；已有定向配置优先。"] : [
        "该范围内尚未更新的用户将不再收到本版本的提示。",
        "手机获取最新配置后，将解除本版本产生的强制更新拦截；其他有效的发布规则不受影响。",
        "已更新的手机保留当前版本，不会回退或清除数据。",
      ]}
      note={confirmation.enable ? undefined : "终止后不可恢复或再次发布；版本记录和附件会保留。"}
      confirmLabel={confirmation.enable ? "确认发布" : "确认终止发布"} onClose={() => setConfirmation(null)} onConfirm={changeStatus}/>}
  </>;
}

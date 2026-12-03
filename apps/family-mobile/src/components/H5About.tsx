import { activeUpdate, AvailableUpdate, consumeUpdateTestFailure, isNewer, setInstalledVersion, useActiveUpdate, useInstalledVersion } from '../data/appUpdate';
import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, LoaderCircle } from 'lucide-react';
import logo from '../assets/u2g-logo.png';
import packageInfo from '../../package.json';

// 来源：协作规范/当前项目状态.md 的 2026-12-02、2026-12-03 验收记录。
// 这些是本地预览变更，不将其包装成已发布的历史版本。
const updates = [
  { id: '2026-12-03', version: `V${packageInfo.version}`, date: '2026年12月3日', title: '地址选择与设置体验优化', details: ['我的地址支持地图选点、地点搜索与保存。', '设置集中提供账号注销流程体验、关于我们和退出登录。', '今日动态按老人归属展示报名、提醒和家庭互动记录。', '互动记录合并留言筛选，优化底部弹层滚动。'] },
  { id: '2026-12-02', version: '历史更新', date: '2026年12月2日', title: '家庭照片与视频支持点赞', details: ['照片、视频详情支持点赞和取消点赞。', '不同家人分别点赞，点赞数量随操作更新。', '同一浏览器中的点赞状态刷新后保留。'], note: '该次预览更新未单独记录版本号。' },
];

export function H5About({ onBack, requiredUpdate }: { onBack: () => void; requiredUpdate?: AvailableUpdate }) {
  const [page, setPage] = useState<'about' | 'logs' | 'detail' | 'update'>(requiredUpdate ? 'update' : 'about');
  const [selected, setSelected] = useState(updates[0]);
  const [phase, setPhase] = useState<'idle' | 'checking' | 'available' | 'updating' | 'done' | 'latest' | 'unavailable' | 'error'>(requiredUpdate ? 'available' : 'idle');
  const installedVersion = useInstalledVersion();
  const available = useActiveUpdate();
  const [target, setTarget] = useState<AvailableUpdate | null>(requiredUpdate ?? null);

  const [progress, setProgress] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stop = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
  useEffect(() => stop, []);
  const locked = !!requiredUpdate && requiredUpdate.strategy === 'required' && isNewer(requiredUpdate.version, installedVersion);
  useEffect(() => {
    if (page !== 'update' || !['available', 'updating', 'error'].includes(phase) || JSON.stringify(available) === JSON.stringify(target)) return;
    stop(); setProgress(0); setTarget(available); setPhase(!available ? 'unavailable' : isNewer(available.version, installedVersion) ? 'available' : 'latest');
  }, [available, page, phase, target, installedVersion]);
  const back = () => { if (locked) return; stop(); setPhase('idle'); setProgress(0); if (page === 'about') onBack(); else setPage(page === 'detail' ? 'logs' : 'about'); };
  const backLabel = page === 'about' ? '返回设置' : page === 'detail' ? '返回更新日志' : '返回关于我们';
  const checkVersion = () => {
    stop(); setPage('update'); setPhase('checking');
    timer.current = setTimeout(() => { timer.current = null; const update = activeUpdate(); setTarget(update); setPhase(!update ? 'unavailable' : isNewer(update.version, installedVersion) ? 'available' : 'latest'); }, 600);
  };
  const startUpdate = () => {
    const update = activeUpdate();
    if (!update || !target || JSON.stringify(update) !== JSON.stringify(target) || !isNewer(update.version, installedVersion)) { checkVersion(); return; }
    stop(); setProgress(0); setPhase('updating');
    let value = 0;
    const tick = () => {
      const current = activeUpdate();
      if (JSON.stringify(current) !== JSON.stringify(update)) { checkVersion(); return; }
      value += 20; setProgress(value);
      if (value === 40 && consumeUpdateTestFailure()) { timer.current = null; setPhase('error'); return; }
      if (value >= 100) { timer.current = null; setInstalledVersion(update.version); setPhase('done'); }
      else timer.current = setTimeout(tick, 400);
    };
    timer.current = setTimeout(tick, 400);
  };
  return <div className="min-h-full space-y-5 p-4 pb-8">
    <header className="flex items-center gap-3"><button hidden={locked} type="button" aria-label={backLabel} onClick={back} className="rounded-full bg-white p-3 text-slate-600"><ArrowLeft size={18}/></button><h2 className="font-bold text-slate-900">{page === 'about' ? '关于我们' : page === 'logs' ? '更新日志' : page === 'update' ? '版本更新' : '更新详情'}</h2></header>
    {page === 'about' ? <>
      <section className="flex flex-col items-center px-4 pb-5 pt-8 text-center">
        <img src={logo} alt="UNDER2" className="h-20 w-20 object-contain"/>
        <h3 className="mt-5 text-lg font-bold text-slate-900">智慧养老</h3>
        <p className="mt-2 text-xs text-slate-500">当前版本 {`V${installedVersion}`}</p>
      </section>
      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <button type="button" onClick={checkVersion} className="flex min-h-16 w-full items-center justify-between p-4 text-sm font-semibold text-slate-900"><span>版本更新</span><span className="flex items-center gap-2">{available && isNewer(available.version, installedVersion) && <span className="rounded bg-blue-50 px-2 py-1 text-[10px] text-blue-600">可更新</span>}<ChevronRight size={17} className="text-slate-300"/></span></button>
        <button type="button" onClick={() => setPage('logs')} className="flex min-h-16 w-full items-center justify-between p-4 text-sm font-semibold text-slate-900">更新日志<ChevronRight size={17} className="text-slate-300"/></button>
      </div>

    </> : page === 'update' ? <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
      {locked && <p className="text-sm text-slate-500">完成更新后即可继续使用。</p>}
      {phase === 'checking' && <div role="status" className="flex items-center gap-3 py-6 text-sm text-slate-600"><LoaderCircle className="animate-spin text-blue-600" size={22}/>正在检查新版本…</div>}
      {phase === 'available' && <><h3 className="text-lg font-bold">{target?.title?.trim() || '发现新版本'} <span className="whitespace-nowrap">V{target?.version}</span></h3><p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-500">{target?.notes}</p><div className="flex gap-3">{!locked && <button type="button" onClick={back} className="min-h-12 flex-1 rounded-xl bg-slate-100 text-sm">稍后</button>}<button type="button" onClick={startUpdate} className="min-h-12 flex-1 rounded-xl bg-blue-600 text-sm font-bold text-white">立即更新</button></div></>}
      {phase === 'updating' && <><h3 className="text-lg font-bold">正在更新…</h3><div role="progressbar" aria-label="更新进度" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="h-2 overflow-hidden rounded-full bg-blue-50"><div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${progress}%` }}/></div><p aria-live="polite" className="text-right text-sm text-blue-600">{progress}%</p>{!locked && <button type="button" onClick={back} className="min-h-11 w-full text-sm text-slate-500">取消更新</button>}</>}
      {phase === 'error' && <><h3 role="alert" className="text-lg font-bold">更新失败，请重试</h3><button type="button" onClick={startUpdate} className="min-h-12 w-full rounded-xl bg-blue-600 text-sm font-bold text-white">重试更新</button>{!locked && <button type="button" onClick={back} className="min-h-11 w-full text-sm text-slate-500">稍后</button>}</>}
      {phase === 'unavailable' && <><h3 role="status" className="text-lg font-bold">暂无可用更新</h3><button type="button" onClick={back} className="min-h-12 w-full rounded-xl bg-blue-600 text-sm font-bold text-white">返回关于我们</button></>}
      {(phase === 'done' || phase === 'latest') && <><h3 role="status" className="text-lg font-bold">{phase === 'done' ? '更新完成' : '当前无需更新'}</h3><p className="text-sm text-slate-500">当前版本 V{installedVersion}</p><button type="button" onClick={back} className="min-h-12 w-full rounded-xl bg-blue-600 text-sm font-bold text-white">完成</button>{new URLSearchParams(window.location.search).has('acceptance') && <button type="button" onClick={() => { stop(); setInstalledVersion(packageInfo.version); setProgress(0); setPhase('idle'); setPage('about'); }} className="min-h-11 w-full text-xs text-slate-500">重置更新体验</button>}</>}
    </section> : page === 'logs' ? <>
      <p className="text-xs text-slate-500">预览更新记录</p>
      <ol className="ml-2 border-l border-slate-200">{updates.map((entry, index) => <li key={entry.id} className="relative pb-6 pl-5 last:pb-0"><span className={`absolute -left-[5px] top-5 h-2.5 w-2.5 rounded-full border-2 border-slate-50 ${index === 0 ? 'bg-blue-600' : 'bg-slate-300'}`}/><button type="button" onClick={() => { setSelected(entry); setPage('detail'); }} className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-left"><span className="flex items-center gap-2"><strong className="text-sm text-slate-900">{entry.version}</strong>{index === 0 && <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-600">最新</span>}<ChevronRight size={16} className="ml-auto text-slate-300"/></span><span className="mt-3 block text-sm text-slate-600">{entry.title}</span><time className="mt-3 block text-xs text-slate-400">{entry.date}</time></button></li>)}</ol>
    </> : <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"><div><strong className="text-lg text-slate-900">{selected.version}</strong><p className="mt-1 text-xs text-slate-400">{selected.date} · 预览更新</p></div><h3 className="text-sm font-bold text-slate-900">{selected.title}</h3><ul className="list-disc space-y-3 pl-4 text-sm leading-relaxed text-slate-600">{selected.details.map(text => <li key={text}>{text}</li>)}</ul>{selected.note && <p className="text-xs text-slate-400">{selected.note}</p>}</section>}
  </div>;
}

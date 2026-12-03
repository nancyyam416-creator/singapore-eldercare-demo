import { H5About } from './H5About';
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ChevronRight } from 'lucide-react';

export function H5Settings({ onBack, onLogout }: { onBack: () => void; onLogout: () => void }) {
  const [page, setPage] = useState<'main' | 'about' | 'delete' | 'result'>('main');
  const [confirming, setConfirming] = useState(false);
  const title = page === 'delete' || page === 'result' ? '账号注销' : '设置';
  if (page === 'about') return <H5About onBack={() => setPage('main')} />;
  return <div className="min-h-full space-y-5 p-4 pb-8">
    <header className="flex items-center gap-3"><button type="button" aria-label={page === 'main' ? '返回我的' : '返回设置'} onClick={() => page === 'main' ? onBack() : setPage('main')} className="rounded-full bg-white p-3 text-slate-600"><ArrowLeft size={18}/></button><h2 className="font-bold text-slate-900">{title}</h2></header>
    {page === 'main' && <>
      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">{[['delete', '账号注销'], ['about', '关于我们']].map(([key, label]) => <button key={key} type="button" onClick={() => setPage(key as 'delete' | 'about')} className="flex min-h-16 w-full items-center justify-between p-4 text-sm font-semibold text-slate-900">{label}<ChevronRight size={17} className="text-slate-300"/></button>)}</div>
      <button type="button" onClick={onLogout} className="min-h-12 w-full rounded-xl border border-slate-200 bg-white text-sm font-bold text-rose-600">退出登录</button>
    </>}

    {page === 'delete' && <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"><h3 className="font-bold text-slate-900">注销前请确认</h3><p className="text-sm leading-relaxed text-slate-600">当前为功能预览，尚未接入真实账号注销服务。此处仅体验确认流程，不会注销账号，也不会删除老人、家庭或共享记录。</p><button type="button" onClick={() => setConfirming(true)} className="min-h-12 w-full rounded-xl bg-blue-600 text-sm font-bold text-white">继续注销流程</button></section>}
    {page === 'result' && <section role="status" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"><h3 className="font-bold text-slate-900">注销流程体验完成</h3><p className="text-sm leading-relaxed text-slate-600">未提交真实注销申请，账号和数据保持不变。</p><button type="button" onClick={() => setPage('main')} className="min-h-12 w-full rounded-xl bg-blue-600 text-sm font-bold text-white">返回设置</button></section>}
    {confirming && document.getElementById('h5-phone-screen') && createPortal(<div className="absolute inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-6"><section role="dialog" aria-modal="true" aria-labelledby="delete-account-title" className="w-full space-y-4 rounded-2xl bg-white p-5 shadow-xl"><h3 id="delete-account-title" className="font-bold">确认体验账号注销？</h3><p className="text-sm leading-relaxed text-slate-500">本次确认仅展示流程结果，不会实际注销账号或删除任何数据。</p><div className="flex gap-3"><button type="button" autoFocus onClick={() => setConfirming(false)} className="min-h-11 flex-1 rounded-xl bg-slate-100 text-sm">取消</button><button type="button" onClick={() => { setConfirming(false); setPage('result'); }} className="min-h-11 flex-1 rounded-xl bg-blue-600 text-sm font-bold text-white">确认体验</button></div></section></div>, document.getElementById('h5-phone-screen')!)}
  </div>;
}

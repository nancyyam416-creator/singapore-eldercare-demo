import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, UserRound } from 'lucide-react';
import { ChildProfile, saveChildProfile } from '../data/childProfile';

export function H5PersonalProfile({ profile, onCancel, onSaved }: { profile: ChildProfile; onCancel: () => void; onSaved: (profile: ChildProfile) => void }) {
  const [name, setName] = useState(profile.name);
  const [avatar, setAvatar] = useState(profile.avatar);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const version = useRef(0);
  useEffect(() => () => { version.current++; }, []);
  const pick = async (file?: File) => {
    const current = ++version.current;
    setError(''); setLoading(false);
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setError('请选择 JPG、PNG 或 WebP 图片。'); return; }
    if (file.size > 1024 * 1024) { setError('图片不能超过 1MB，请选择较小的图片。'); return; }
    setLoading(true);
    try {
      const value = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(file); });
      await new Promise<void>((resolve, reject) => { const image = new Image(); image.onload = () => image.naturalWidth && image.naturalHeight ? resolve() : reject(); image.onerror = reject; image.src = value; });
      if (current === version.current) setAvatar(value);
    } catch { if (current === version.current) setError('图片无法读取，请换一张图片。'); }
    finally { if (current === version.current) setLoading(false); }
  };
  const save = () => {
    if (!name.trim()) { setError('请输入姓名'); return; }
    const next = { name: name.trim(), avatar };
    try { saveChildProfile(next); onSaved(next); }
    catch { setError('保存失败，可能是本地存储空间不足，请缩小图片后重试。'); }
  };
  return <div className="min-h-full space-y-5 p-4 pb-8">
    <header className="flex items-center gap-3"><button type="button" aria-label="取消编辑个人资料" onClick={onCancel} className="rounded-full bg-white p-3 text-slate-600"><ArrowLeft size={18}/></button><h2 className="font-bold">个人资料</h2></header>
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex flex-col items-center gap-3">{avatar ? <img src={avatar} alt="头像预览" className="h-20 w-20 rounded-full object-cover"/> : <span className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-50 text-blue-600"><UserRound size={32}/></span>}<label className="relative cursor-pointer text-sm font-semibold text-blue-600">更换头像<input aria-label="选择头像图片" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => { void pick(event.target.files?.[0]); event.target.value = ''; }} className="absolute inset-0 h-full w-full cursor-pointer opacity-0"/></label><p className="text-xs text-slate-400">支持 JPG、PNG、WebP，最大 1MB</p></div>
      <label className="block text-sm font-semibold">姓名<input value={name} onChange={event => setName(event.target.value)} maxLength={30} className="mt-2 w-full rounded-xl border border-slate-200 p-3 font-normal"/></label>
      <div><span className="text-sm font-semibold">手机号</span><p className="mt-2 text-sm text-slate-500">138****8899</p></div>
    </section>
    {loading && <p role="status" className="text-xs text-slate-500">正在读取图片…</p>}
    {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
    <div className="flex gap-3"><button type="button" onClick={onCancel} className="min-h-12 flex-1 rounded-xl bg-slate-100 text-sm">取消</button><button type="button" disabled={loading} onClick={save} className="min-h-12 flex-1 rounded-xl bg-blue-600 text-sm font-bold text-white disabled:opacity-40">保存</button></div>
  </div>;
}

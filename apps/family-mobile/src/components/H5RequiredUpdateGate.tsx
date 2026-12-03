import React, { useEffect, useRef } from 'react';
import { H5About } from './H5About';
import { isNewer, useActiveUpdate, useInstalledVersion } from '../data/appUpdate';

export function H5RequiredUpdateGate() {
  const update = useActiveUpdate();
  const installed = useInstalledVersion();
  const required = update?.strategy === 'required' && isNewer(update.version, installed);
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!required || !layer.current) return;
    const node = layer.current;
    const siblings = [...node.parentElement!.children].filter(element => element !== node) as HTMLElement[];
    const before = siblings.map(element => element.inert);
    const focus = document.activeElement as HTMLElement | null;
    siblings.forEach(element => { element.inert = true; });
    node.focus();
    return () => { siblings.forEach((element, index) => { element.inert = before[index]; }); if (focus?.isConnected) focus.focus(); };
  }, [required]);
  if (!required) return null;
  return <div ref={layer} tabIndex={-1} role="dialog" aria-modal="true" aria-label="需要更新版本" className="absolute inset-0 z-[200] overflow-y-auto overscroll-contain bg-slate-50 pt-6 outline-none"><H5About requiredUpdate={update} onBack={() => {}}/></div>;
}

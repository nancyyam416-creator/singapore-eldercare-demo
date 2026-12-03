import { useEffect, useState, useSyncExternalStore } from 'react';
import { readAvailableAppUpdate } from '../../../产品理解/90 原型与Mock素材/mock/子女端更新演示共享.js';
import packageInfo from '../../package.json';
export type AvailableUpdate = { id: string; title?: string; platform?: 'android' | 'ios' | null; brands?: string[]; version: string; notes: string; strategy: 'optional' | 'required'; minimumSupportedVersion: string | null };
export function activeUpdate(): AvailableUpdate | null { const value = readAvailableAppUpdate('u2care', installedVersion); return value ? { ...value, strategy: value.strategy === 'required' ? 'required' : 'optional' } : null; }
export function isNewer(candidate: string, current: string) {
  const left = candidate.split('.').map(Number), right = current.split('.').map(Number);
  for (let index = 0; index < 3; index++) if (left[index] !== right[index]) return left[index] > right[index];
  return false;
}
let installedVersion = packageInfo.version;
const listeners = new Set<() => void>();
export function setInstalledVersion(version: string) { installedVersion = version; listeners.forEach(listener => listener()); }
export function useInstalledVersion() { return useSyncExternalStore(listener => { listeners.add(listener); return () => { listeners.delete(listener); }; }, () => installedVersion); }
export function useActiveUpdate() {
  const currentVersion = useInstalledVersion();
  const [value, setValue] = useState(activeUpdate);
  useEffect(() => {
    const read = () => setValue(previous => { const next = activeUpdate(); return JSON.stringify(previous) === JSON.stringify(next) ? previous : next; });
    read();
    const timer = window.setInterval(read, 500);
    window.addEventListener('focus', read); document.addEventListener('visibilitychange', read);
    return () => { clearInterval(timer); window.removeEventListener('focus', read); document.removeEventListener('visibilitychange', read); };
  }, [currentVersion]);
  return value;
}
let injectedFailureUsed = false;
export function consumeUpdateTestFailure() {
  const params = new URLSearchParams(window.location.search);
  if (!injectedFailureUsed && params.has('acceptance') && params.get('updateFailure') === 'once') { injectedFailureUsed = true; return true; }
  return false;
}

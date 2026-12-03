declare module '*子女端更新演示共享.js' {
  export function readAvailableAppUpdate(targetId: 'u2care', currentVersion: string): {
    id: string;
    version: string;
    minimumSupportedVersion: string | null;
    title?: string | null;
    platform?: 'android' | 'ios' | null;
    brands?: string[];
    notes: string;
    strategy: 'optional' | 'required';
  } | null;
}

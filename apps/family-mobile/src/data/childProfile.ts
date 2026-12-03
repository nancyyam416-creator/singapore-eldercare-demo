import { mockApplicantId } from './familyBinding';
export type ChildProfile = { name: string; avatar?: string };
const key = `h5-profile:${mockApplicantId}`;
const defaultKey = `${key}:generated-name-v1`;
let sessionDefaultName: string | undefined;
function readDefaultName() {
  try {
    const stored = localStorage.getItem(defaultKey);
    if (stored && /^UBuddy\d{4}$/.test(stored)) return stored;
  } catch { /* Keep the same in-memory name when storage is unavailable. */ }
  if (!sessionDefaultName) {
    const random = crypto.getRandomValues(new Uint32Array(1))[0] % 10000;
    sessionDefaultName = `UBuddy${String(random).padStart(4, '0')}`;
  }
  try { localStorage.setItem(defaultKey, sessionDefaultName); } catch { /* No saved-state claim; retry with the same name on the next read. */ }
  return sessionDefaultName;
}
export function readChildProfile(): ChildProfile {
  try { const value = JSON.parse(localStorage.getItem(key) || 'null'); if (value && typeof value.name === 'string' && value.name.trim()) return { name: value.name, avatar: typeof value.avatar === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(value.avatar) ? value.avatar : undefined }; } catch { /* Use existing identity display when storage is unavailable. */ }
  return { name: readDefaultName() };
}
export function saveChildProfile(profile: ChildProfile) {
  const name = profile.name.trim();
  if (!name) throw new Error('请输入姓名');
  const value = JSON.stringify({ name, avatar: profile.avatar });
  localStorage.setItem(key, value);
  if (localStorage.getItem(key) !== value) throw new Error('个人资料未保存');
}

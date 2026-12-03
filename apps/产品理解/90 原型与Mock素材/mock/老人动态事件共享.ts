export type ElderTimelineEvent = { id: string; elderId: string; type: 'community' | 'medication' | 'task'; occurredAt: string; scheduledAt?: string; title: string; status: string; sourceId: string };
export type ElderTimelinePlan = { id: string; elderId: string; type: 'medication' | 'task'; scheduledAt: string; title: string; status: string };
const key = 'eldercare_timeline_v1';
const cookieValue = (name: string) => document.cookie.split('; ').find(x => x.startsWith(name + '='))?.slice(name.length + 1);
function read(): { events: ElderTimelineEvent[]; plans: ElderTimelinePlan[] } {
  try {
    const manifest = cookieValue(key + '_manifest');
    let raw = cookieValue(key);
    if (manifest) {
      const [revision, count] = manifest.split(':');
      if (!revision || !Number.isInteger(Number(count)) || Number(count) < 1 || Number(count) > 32) throw new Error();
      const chunks = Array.from({ length: Number(count) }, (_, index) => cookieValue(`${key}_${revision}_${index}`));
      if (chunks.some(chunk => chunk === undefined)) throw new Error();
      raw = chunks.join('');
    }
    const data = JSON.parse(decodeURIComponent(raw || '{"events":[],"plans":[]}'));
    return { events: Array.isArray(data.events) ? data.events : [], plans: Array.isArray(data.plans) ? data.plans : [] };
  } catch { return { events: [], plans: [] }; }
}
function write(data: ReturnType<typeof read>) {
  const value = encodeURIComponent(JSON.stringify(data));
  const chunks = value.match(/.{1,3000}/g) || [''];
  if (chunks.length > 32) throw new Error('本地动态空间不足');
  const previous = cookieValue(key + '_manifest');
  const revision = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const written: string[] = [];
  try {
    chunks.forEach((chunk, index) => {
      const name = `${key}_${revision}_${index}`; written.push(name);
      document.cookie = `${name}=${chunk}; path=/; max-age=2592000; samesite=lax`;
      if (cookieValue(name) !== chunk) throw new Error('动态保存失败');
    });
    const manifest = `${revision}:${chunks.length}`;
    document.cookie = `${key}_manifest=${manifest}; path=/; max-age=2592000; samesite=lax`;
    if (cookieValue(key + '_manifest') !== manifest) throw new Error('动态保存失败');
  } catch (error) { written.forEach(name => { document.cookie = `${name}=; path=/; max-age=0`; }); throw error; }
  if (previous) { const [old, count] = previous.split(':'); for (let index = 0; index < Math.min(Number(count), 32); index++) document.cookie = `${key}_${old}_${index}=; path=/; max-age=0`; }
  window.dispatchEvent(new Event(key));
}
export function readElderTimelineEvents() { return read().events; }
export function readElderTimelinePlans() { return read().plans; }
export function appendElderTimelineEvent(event: ElderTimelineEvent) {
  if (!event.id || !event.elderId || !Number.isFinite(Date.parse(event.occurredAt))) throw new Error('事件缺少身份或时间');
  const data = read();
  if (data.events.some(item => item.id === event.id && item.elderId === event.elderId)) return;
  write({ ...data, events: [...data.events, event] });
}
export function upsertElderTimelinePlan(plan: ElderTimelinePlan) {
  if (!plan.id || !plan.elderId || !Number.isFinite(Date.parse(plan.scheduledAt))) throw new Error('计划缺少身份或时间');
  const data = read();
  write({ ...data, plans: [...data.plans.filter(item => !(item.id === plan.id && item.elderId === plan.elderId)), plan] });
}
export function subscribeElderTimelineEvents(listener: () => void) {
  let previous = document.cookie;
  const timer = window.setInterval(() => { if (previous !== document.cookie) { previous = document.cookie; listener(); } }, 1000);
  window.addEventListener(key, listener);
  return () => { clearInterval(timer); window.removeEventListener(key, listener); };
}

export type MediaLikeActor = { id: string; name: string };
const key = 'eldercare_media_likes_v1';
function read(): Record<string, Record<string, MediaLikeActor & { liked: boolean; updatedAt?: string }>> {
  try { return JSON.parse(decodeURIComponent(document.cookie.split('; ').find(x => x.startsWith(key + '='))?.slice(key.length + 1) || '{}')); } catch { return {}; }
}
export function readMediaLikes(mediaId: string, seeds: MediaLikeActor[] = []) {
  const people = new Map(seeds.map(p => [p.id, p]));
  Object.values(read()[mediaId] || {}).forEach(p => p.liked ? people.set(p.id, { id: p.id, name: p.name }) : people.delete(p.id));
  return [...people.values()];
}
export function setMediaLike(mediaId: string, actor: MediaLikeActor, liked: boolean) {
  const data = read();
  if (data[mediaId]?.[actor.id]?.liked === liked) return;
  data[mediaId] = { ...data[mediaId], [actor.id]: { ...actor, liked, updatedAt: new Date().toISOString() } };
  const encoded = encodeURIComponent(JSON.stringify(data));
  if (encoded.length > 3500) throw new Error('本地点赞记录空间不足');
  document.cookie = `${key}=${encoded}; path=/; max-age=2592000; samesite=lax`;
  if (read()[mediaId]?.[actor.id]?.liked !== liked) throw new Error('点赞保存失败');
  window.dispatchEvent(new Event(key));
}
export function subscribeMediaLikes(listener: () => void) {
  let previous = document.cookie;
  const timer = window.setInterval(() => { if (previous !== document.cookie) { previous = document.cookie; listener(); } }, 1000);
  window.addEventListener(key, listener);
  return () => { clearInterval(timer); window.removeEventListener(key, listener); };
}

export function readMediaLikeEvents() {
  return Object.entries(read()).flatMap(([mediaId, actors]) => Object.values(actors).filter(actor => actor.liked && actor.updatedAt).map(actor => ({ mediaId, actorId: actor.id, actorName: actor.name, createdAt: actor.updatedAt!, id: `${mediaId}/${actor.id}/${actor.updatedAt}` })));
}

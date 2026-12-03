import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ArrowLeft } from 'lucide-react';
import { familyCityCatalog, readFamilyCity, saveFamilyCity } from '../../../产品理解/90 原型与Mock素材/mock/家人城市共享';
import { mockApplicantId } from '../data/familyBinding';
type Address = { latitude: number; longitude: number; label: string; updatedAt: string; cityId?: string };
type Place = { latitude: number; longitude: number; label: string };
const searchCache = new Map<string, Place[]>();
let lastSearchAt = 0;
const storageKey = `h5-address:${mockApplicantId}`;
function readAddress(): Address | null { try { const a = JSON.parse(localStorage.getItem(storageKey) || 'null'); return a && Number.isFinite(a.latitude) && Number.isFinite(a.longitude) ? a : null; } catch { return null; } }
export function H5MyAddress({ onBack }: { onBack: () => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchStatus, setSearchStatus] = useState('');
  const searchRequest = useRef<AbortController | null>(null);
  const searchVersion = useRef(0);
  const invalidateSearch = () => { searchVersion.current++; searchRequest.current?.abort(); setSearching(false); setResults([]); setSearchStatus(''); };
  useEffect(() => () => { searchVersion.current++; searchRequest.current?.abort(); }, []);
  const search = async (event: React.FormEvent) => {
    event.preventDefault();
    const term = query.trim();
    invalidateSearch();
    if (!term) return;
    const version = searchVersion.current;
    if (searchCache.has(term)) { const found = searchCache.get(term)!; setResults(found); setSearchStatus(found.length ? '' : '没有找到相关地点，请换个名称或在地图上选点。'); return; }
    if (Date.now() - lastSearchAt < 1100) { setSearchStatus('请稍后再搜索。'); return; }
    const controller = new AbortController(); searchRequest.current = controller;
    const timer = setTimeout(() => controller.abort(), 12000);
    setSearching(true); lastSearchAt = Date.now();
    try {
      const url = new URL(import.meta.env.VITE_ADDRESS_SEARCH_URL || 'https://photon.komoot.io/api/');
      url.searchParams.set('q', term); url.searchParams.set('limit', '5');
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!Array.isArray(data.features)) throw new Error();
      const found: Place[] = data.features.flatMap((feature: any) => {
        const [longitude, latitude] = feature.geometry?.coordinates || [];
        const props = feature.properties || {};
        const label = [...new Set([props.name, [props.housenumber, props.street].filter(Boolean).join(' '), props.city, props.state, props.country].filter(Boolean))].join(' · ');
        return Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 && label ? [{ latitude, longitude, label }] : [];
      });
      searchCache.set(term, found);
      if (version !== searchVersion.current) return;
      setResults(found); setSearchStatus(found.length ? '' : '没有找到相关地点，请换个名称或在地图上选点。');
    } catch { if (version === searchVersion.current) setSearchStatus('搜索暂不可用，请重试或在地图上选点。'); }
    finally { clearTimeout(timer); if (version === searchVersion.current) setSearching(false); }
  };
  const [saved, setSaved] = useState(readAddress);
  const [editing, setEditing] = useState(false);
  const [point, setPoint] = useState<{ latitude: number; longitude: number } | null>(null);
  const [label, setLabel] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [tilesFailed, setTilesFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const mapElement = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.Marker | null>(null);
  const tiles = useRef<L.TileLayer | null>(null);
  const choose = (latlng: L.LatLng) => { const next = latlng.wrap(); setPoint({ latitude: next.lat, longitude: next.lng }); setLabel(''); marker.current?.setLatLng(next); };
  useEffect(() => {
    if (!editing || !mapElement.current) return;
    const city = readFamilyCity(mockApplicantId)?.city;
    const start: L.LatLngExpression = saved ? [saved.latitude, saved.longitude] : city ? [city.latitude, city.longitude] : [1.3521, 103.8198];
    const instance = L.map(mapElement.current, { zoomControl: true }).setView(start, saved ? 16 : 12);
    map.current = instance;
    setReady(false); setTilesFailed(false);
    tiles.current = L.tileLayer(import.meta.env.VITE_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors' }).addTo(instance);
    tiles.current.on('tileerror', () => setTilesFailed(true));
    tiles.current.on('tileload', () => setReady(true));
    const icon = L.divIcon({ className: '', html: '<span style="display:block;width:24px;height:24px;background:#155dfc;border:3px solid white;border-radius:50%;box-shadow:0 2px 8px #334155"></span>', iconSize: [24,24], iconAnchor: [12,12] });
    marker.current = L.marker(start, { draggable: true, icon }).addTo(instance);
    marker.current.on('dragend', () => choose(marker.current!.getLatLng()));
    instance.on('click', event => choose(event.latlng));
    const timer = setTimeout(() => instance.invalidateSize(), 100);
    return () => { clearTimeout(timer); instance.remove(); map.current = null; };
  }, [editing]);
  const cancel = () => { invalidateSearch(); setEditing(false); };
  const open = () => { invalidateSearch(); setQuery(''); setPoint(saved ? { latitude: saved.latitude, longitude: saved.longitude } : null); setLabel(saved?.label || ''); setError(''); setEditing(true); };
  const save = async () => {
    if (!point) return;
    setBusy(true); setError('');
    let cityId: string | undefined;
    let resolvedLabel = label.trim();
    try {
      const response = await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?' + new URLSearchParams({ latitude: String(point.latitude), longitude: String(point.longitude), localityLanguage: 'zh' }), { signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error();
      const data = await response.json();
      const names = [data.city, data.locality];
      const city = familyCityCatalog.find(c => [c.name, ...c.aliases].some(n => names.includes(n)) || (c.id === 'SG-SIN' && data.countryCode === 'SG'));
      cityId = city?.id;
      if (!resolvedLabel) resolvedLabel = [...new Set([data.countryName, data.city, data.locality].filter(Boolean))].join(' · ');
    } catch { /* Address coordinates remain usable; never infer a weather city. */ }
    const next = { ...point, label: resolvedLabel || '地图选定位置', updatedAt: new Date().toISOString(), cityId };
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      if (cityId) { try { saveFamilyCity(mockApplicantId, cityId, 'child-location-confirmed'); } catch { setError('地址已保存，天气城市暂未同步。'); } }
      else setError('地址已保存，未识别天气城市，原城市保持不变。');
      setSaved(next); setEditing(false);
    } catch { setError('地址保存失败，请重试。'); }
    finally { setBusy(false); }
  };
  return <div className="space-y-4 p-4 pb-8">
    <header className="flex items-center gap-3"><button disabled={busy} aria-label={editing ? '取消选址' : '返回我的'} onClick={() => editing ? cancel() : onBack()} className="rounded-full bg-white p-3"><ArrowLeft size={18}/></button><h2 className="font-bold">{editing ? '地图选址' : '我的地址'}</h2></header>
    {!editing ? <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"><strong className="block text-sm">{saved?.label || '尚未设置地址'}</strong>{saved && <p className="text-xs text-slate-500">{saved.latitude.toFixed(6)}, {saved.longitude.toFixed(6)}</p>}<button onClick={open} className="w-full rounded-xl bg-blue-600 p-3 text-sm font-bold text-white">{saved ? '修改地址' : '地图选择地址'}</button></section> : <>
      <form onSubmit={search} className="flex gap-2"><input aria-label="搜索地址或地点" value={query} onChange={event => { invalidateSearch(); setQuery(event.target.value); }} placeholder="输入地址或地点" maxLength={180} className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white p-3 text-sm"/><button disabled={busy || !query.trim()} className="rounded-xl bg-blue-600 px-4 text-sm font-bold text-white disabled:opacity-40">搜索</button></form>
      <div aria-live="polite" className="text-xs text-slate-500">{searching ? '正在搜索…' : searchStatus}</div>
      {results.length > 0 && <ul aria-label="地址搜索结果" className="max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 bg-white">{results.map((result, index) => <li key={index}><button type="button" disabled={busy} onClick={() => { invalidateSearch(); setPoint({ latitude: result.latitude, longitude: result.longitude }); setLabel(result.label); const location = L.latLng(result.latitude, result.longitude); marker.current?.setLatLng(location); map.current?.setView(location, 16); }} className="w-full p-3 text-left text-sm">{result.label}</button></li>)}</ul>}
      <p className="text-xs text-slate-500">点击地图或拖动蓝色标记选址。</p>
      <div ref={mapElement} aria-label="地址选择地图" className="relative z-0 h-80 overflow-hidden rounded-xl border border-slate-200"/>
      {tilesFailed && <div role="alert" className="text-xs text-rose-600">地图部分内容加载失败，请检查网络。<button onClick={() => { setTilesFailed(false); tiles.current?.redraw(); }} className="ml-2 text-blue-600">重新加载地图</button></div>}
      <div className="space-y-2"><label htmlFor="address-detail" className="block text-sm font-semibold text-slate-900">详细地址</label><p id="address-detail-hint" className="text-xs text-slate-500">可补充楼栋、楼层、门牌号</p><input id="address-detail" aria-describedby="address-detail-hint" value={label} onChange={event => setLabel(event.target.value)} maxLength={300} placeholder="填写详细地址（选填）" className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"/></div>
      <div className="flex gap-2"><button disabled={busy} onClick={cancel} className="flex-1 rounded-xl bg-slate-100 p-3 text-sm">取消</button><button disabled={busy || !point || !ready} onClick={save} className="flex-1 rounded-xl bg-blue-600 p-3 text-sm font-bold text-white disabled:opacity-40">{busy ? '处理中…' : '确认保存地址'}</button></div>
    </>}
    {error && <p role="status" className="text-xs text-slate-500">{error}</p>}
  </div>;
}

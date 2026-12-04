import { useEffect, useRef, useState } from "react";
import { MapPin, Search } from "lucide-react";

const sampleAddresses = [
  ["bukit-merah", "红山社区", "12 Bukit Merah View, Singapore 151012", 1.286, 103.823, 23, 71],
  ["toa-payoh", "大巴窑社区", "85 Lorong 4 Toa Payoh, Singapore 310085", 1.335, 103.850, 57, 47],
  ["queenstown", "女皇镇社区", "46 Commonwealth Drive, Singapore 140046", 1.300, 103.797, 15, 55],
  ["ang-mo-kio", "宏茂桥社区", "305 Ang Mo Kio Avenue 1, Singapore 560305", 1.366, 103.847, 54, 20],
  ["marina-bay", "滨海湾金沙", "10 Bayfront Avenue, Singapore 018956", 1.284, 103.860, 80, 84],
].map(([id, title, address, lat, lng, x, y]) => ({
  mockAddressId: `mock-sg-${id}`, title, country: "新加坡", address, lat, lng, x, y,
}));

export const findMockProjectAddress = (id) => sampleAddresses.find(row => row.mockAddressId === id);

export function MockProjectAddressSearch({ candidate, onSelect }) {
  const [query, setQuery] = useState("");
  const [phase, setPhase] = useState("idle");
  const [results, setResults] = useState([]);
  const input = useRef(null);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const updateQuery = (value) => {
    clearTimeout(timer.current);
    setQuery(value);
    setPhase("idle");
    setResults([]);
    onSelect(null);
  };
  const search = (event) => {
    event.preventDefault();
    clearTimeout(timer.current);
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    onSelect(null);
    setResults([]);
    if (!words.length) {
      setPhase("required");
      input.current?.focus();
      return;
    }
    setPhase("loading");
    timer.current = setTimeout(() => {
      setResults(sampleAddresses.filter(row => words.every(word => `${row.title} ${row.address} ${row.country}`.toLowerCase().includes(word))));
      setPhase("results");
    }, 320);
  };

  return <div className="project-address-search">
    <form className="project-address-picker-actions" onSubmit={search}>
      <div className="input-wrap"><Search size={16} aria-hidden="true"/><input ref={input} aria-label="搜索地址" placeholder="例如：红山、Bukit Merah 或邮编" value={query} onChange={event => updateQuery(event.target.value)} autoFocus/></div>
      <button className="secondary-button" type="submit" disabled={phase === "loading"}>搜索</button>
      <button className="secondary-button" type="button" disabled={!query && !candidate} onClick={() => { updateQuery(""); input.current?.focus(); }}>清空</button>
    </form>
    <small className="assist-text" role="status">
      {phase === "loading" ? "正在搜索地址…" : phase === "required" ? "请输入要搜索的地址、邮编或地点名称。" : phase === "results" ? (results.length ? `找到 ${results.length} 个样例地址` : "未找到匹配地址，请换个关键词或手动填写。") : "可搜索新加坡社区或地标样例。"}
    </small>
    {results.length > 0 && <ul className="project-address-results" aria-label="地址候选">
      {results.map(row => <li key={row.mockAddressId}><button type="button" aria-pressed={row.mockAddressId === candidate?.mockAddressId} onClick={() => onSelect(row)}>
        <MapPin size={16} aria-hidden="true"/><span><b>{row.title}</b><small>{row.address}</small></span>
      </button></li>)}
    </ul>}
    <section className="project-address-preview" aria-labelledby="project-address-preview-heading">
      <div className="project-address-picker-actions"><b id="project-address-preview-heading">新加坡</b><small className="assist-text">示意地图 · 非实际测绘</small></div>
      <div className="project-address-map">
        <svg viewBox="0 0 480 150" preserveAspectRatio="none" aria-hidden="true">
          <rect width="480" height="150" fill="#edf2ea"/>
          <path d="M351 150Q370 89 431 93L480 70V150Z" fill="#d9edf7"/>
          <path d="M0 65Q178 98 480 29M43 0Q140 92 480 115M175 0Q181 62 117 150M342 0Q298 88 322 150" stroke="#fff" strokeWidth="8" fill="none"/>
          <path d="M0 117L396 40M78 0L64 150M263 0Q281 70 441 149" stroke="#fff" strokeWidth="3" fill="none"/>
        </svg>
        {(phase === "results" ? results : sampleAddresses).map(row => <button key={row.mockAddressId} className="project-address-pin" type="button" style={{ left: `${row.x}%`, top: `${row.y}%` }} aria-label={`地图标记：${row.title}`} aria-pressed={row.mockAddressId === candidate?.mockAddressId} title={row.title} onClick={() => onSelect(row)}>
          <MapPin size={21} aria-hidden="true"/>
        </button>)}
        {candidate && <small className="project-address-pin-detail">示意坐标：{candidate.lat.toFixed(3)}, {candidate.lng.toFixed(3)}</small>}
      </div>
    </section>
  </div>;
}

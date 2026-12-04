import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { AdminDrawer } from "./AdminOverlay";
import { MockProjectAddressSearch, findMockProjectAddress } from "./MockProjectAddressSearch";
import "./project-address-picker.css";

const browserKey = import.meta.env.VITE_GOOGLE_MAPS_BROWSER_KEY?.trim();
let sdk;

function loadMaps() {
  if (sdk || window.google?.maps?.importLibrary) return sdk || Promise.resolve();
  sdk = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const callback = "u2gGoogleMapsReady";
    const finish = (error) => {
      clearTimeout(timer);
      delete window[callback];
      if (error) {
        script.remove();
        reject(error);
      } else resolve();
    };
    window[callback] = () => finish();
    const timer = setTimeout(() => finish(new Error("timeout")), 15000);
    script.onerror = () => finish(new Error("network"));
    script.async = true;
    script.src = `https://maps.googleapis.com/maps/api/js?${new URLSearchParams({ key: browserKey, loading: "async", callback, language: "zh-CN", region: "SG" })}`;
    document.head.append(script);
  }).catch(error => {
    sdk = undefined;
    throw error;
  });
  return sdk;
}

export function ProjectAddressPicker({ selection, address, country, onSelect, onClose }) {
  const useMock = !browserKey && new URLSearchParams(window.location.search).has("acceptance");
  const [manual, setManual] = useState(!browserKey && !useMock);
  const [manualAddress, setManualAddress] = useState(address);
  const [manualCountry, setManualCountry] = useState(country);
  const [candidate, setCandidate] = useState(() => useMock ? findMockProjectAddress(selection?.mockAddressId) : null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState(0);
  const host = useRef(null);
  const mapHost = useRef(null);

  useEffect(() => {
    if (manual || !browserKey) return;
    let live = true;
    let widget;
    let map;
    const mapContainer = mapHost.current;
    let reading = false;
    setMessage("正在连接 Google Maps…");
    const handleError = () => {
      if (live) setMessage("暂时无法使用 Google 地址检索。请重试，或手动填写地址。");
    };
    const handleSelection = async ({ placePrediction }) => {
      if (reading || !placePrediction) return;
      reading = true;
      setPending(true);
      setCandidate(null);
      const previous = map?.data.getFeatureById("selection");
      if (previous) map.data.remove(previous);
      setMessage("正在读取所选地址…");
      try {
        const place = placePrediction.toPlace();
        await place.fetchFields({ fields: ["formattedAddress", "location", "addressComponents"] });
        const address = place.formattedAddress;
        const country = place.addressComponents?.find(item => item.types.includes("country"))?.longText;
        const lat = place.location?.lat();
        const lng = place.location?.lng();
        if (!place.id || !address || !country || !Number.isFinite(lat) || !Number.isFinite(lng)) {
          if (live) setMessage("该候选缺少完整地址或位置，请选择更具体的地址。");
          return;
        }
        if (live) {
          map.data.add({ id: "selection", geometry: { lat, lng } });
          map.panTo({ lat, lng });
          map.setZoom(16);
          setCandidate({ address, country, placeId: place.id, lat, lng });
          setMessage("");
        }
      } catch {
        handleError();
      } finally {
        reading = false;
        if (live) setPending(false);
      }
    };
    void (async () => {
      try {
        await loadMaps();
        const [{ PlaceAutocompleteElement }, { Map }] = await Promise.all([
          window.google.maps.importLibrary("places"), window.google.maps.importLibrary("maps"),
        ]);
        if (!live) return;
        map = new Map(mapContainer, { center: { lat: 1.33, lng: 103.83 }, zoom: 12, mapTypeControl: false, streetViewControl: false, fullscreenControl: false });
        widget = new PlaceAutocompleteElement();
        widget.placeholder = "输入街道、邮编或地点名称";
        widget.setAttribute("aria-label", "在 Google Maps 中搜索地址");
        widget.addEventListener("gmp-select", handleSelection);
        widget.addEventListener("gmp-error", handleError);
        host.current?.append(widget);
        setMessage("");
        widget.focus();
      } catch {
        handleError();
      }
    })();
    return () => {
      live = false;
      widget?.removeEventListener("gmp-select", handleSelection);
      widget?.removeEventListener("gmp-error", handleError);
      widget?.remove();
      map?.data.setMap(null);
      mapContainer?.replaceChildren();
    };
  }, [manual, attempt]);

  const chosen = manual ? { address: manualAddress.trim(), country: manualCountry.trim() } : candidate;
  const confirm = () => {
    if (!chosen?.address || !chosen?.country || pending) return;
    const { address, country, mockAddressId, placeId, lat, lng } = chosen;
    onSelect({ address, country, ...(mockAddressId ? { mockAddressId } : {}), ...(placeId ? { placeId, lat, lng } : {}) });
  };
  return <AdminDrawer title="地图选址" className="project-drawer project-address-drawer" onClose={onClose}
    footer={<><button type="button" className="secondary-button" onClick={onClose}>返回</button><button type="button" className="primary-button" disabled={!chosen?.address || !chosen?.country || pending} onClick={confirm}>确认使用</button></>}>
    <div className="project-address-picker">
      {address && <small className="assist-text">原详细地址：{address}</small>}
      {!manual && useMock && <MockProjectAddressSearch candidate={candidate} onSelect={setCandidate}/>}
      {!manual && browserKey && <div className="project-google-address">
        <div ref={host}/>
        <div ref={mapHost} className="project-address-map google-project-map" aria-label="Google 地图"/>
        {message && <div className="project-address-picker-actions"><small className="assist-text" role="status">{message}</small>{message.startsWith("暂时无法") && <button type="button" className="table-action" onClick={() => { setPending(false); setCandidate(null); setAttempt(value => value + 1); }}>重试</button>}</div>}
      </div>}
      {!manual && <div className="project-address-selected">
        <MapPin size={17} aria-hidden="true"/><span><b>{candidate?.title || (candidate ? "当前选中地址" : "尚未选择地址")}</b><small>{candidate?.address || "请搜索地址，或在地图上选择标记。"}</small></span>
      </div>}
      {manual && <div className="form-section">
        {!browserKey && !useMock && <small className="assist-text">地图服务尚未配置，可手动填写地址。</small>}
        <label><span>国家/地区 *</span><input value={manualCountry} onChange={event => setManualCountry(event.target.value)}/></label>
        <label><span>详细地址 *</span><input value={manualAddress} onChange={event => setManualAddress(event.target.value)}/></label>
      </div>}
      {(useMock || browserKey) && <button type="button" className="table-action project-address-manual" onClick={() => { setPending(false); setCandidate(null); setManual(value => !value); }}>{manual ? "返回地图搜索" : "手动填写地址"}</button>}
    </div>
  </AdminDrawer>;
}

"use client";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { GeoJSON as GeoLayer, LatLngBounds, LayerGroup, Map as LMap, TileLayer } from "leaflet";
import unions from "@/data/unions.json";
import { SIGN, type Tone } from "@/lib/meta";

export type Pin = { id: string; name: string; union: string; lat: number; lng: number; tone: Tone | "plain"; label?: string };
type Props = {
  pins: Pin[]; union?: string; selected?: string; onSelect?: (id: string) => void; onUnion?: (code: string) => void;
  /** Admin: click the map to choose a point. */
  onPick?: (lat: number, lng: number) => void; picked?: [number, number] | null; base?: Base; zoomTo?: string;
};
type Base = "plain" | "road" | "satellite";
const BASES: Record<Base, string> = { plain: "সাধারণ", road: "রাস্তা", satellite: "স্যাটেলাইট" };

export default function SchoolMap({ pins, union = "", selected, onSelect, onUnion, onPick, picked, base: initialBase = "plain", zoomTo }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const L = useRef<typeof import("leaflet") | null>(null);
  const land = useRef<GeoLayer | null>(null);
  const dots = useRef<LayerGroup | null>(null);
  const tiles = useRef<TileLayer | null>(null);
  const handlers = useRef({ onSelect, onUnion, onPick });
  const moved = useRef(false); // the first position is set at once, later ones fly there
  const [ready, setReady] = useState(false);
  const [base, setBase] = useState<Base>(initialBase);
  useEffect(() => { handlers.current = { onSelect, onUnion, onPick }; });

  useEffect(() => {
    let gone = false;
    import("leaflet").then((mod) => {
      if (gone || !box.current || map.current) return;
      const leaflet = (mod as unknown as { default?: typeof import("leaflet") }).default ?? mod;
      L.current = leaflet;
      const m = leaflet.map(box.current, { zoomControl: false, zoomSnap: 0.25, fadeAnimation: false, minZoom: 9, maxZoom: 18, scrollWheelZoom: true });
      leaflet.control.zoom({ position: "bottomright", zoomInTitle: "বড় করুন", zoomOutTitle: "ছোট করুন" }).addTo(m);
      m.attributionControl.setPrefix(false);
      m.attributionControl.addAttribution("সীমানা: BBS / OCHA, geoBoundaries (CC BY 3.0 IGO)");
      const names = m.createPane("names"); // union names sit under the school markers
      names.style.zIndex = "450"; names.style.pointerEvents = "none";
      const layer = leaflet.geoJSON(unions as never, {
        style: { className: "union" },
        onEachFeature: (f, l) => {
          l.bindTooltip(f.properties.bn, { permanent: true, direction: "center", className: "union-name", pane: "names" });
          l.on("click", (e) => { if (!handlers.current.onPick) { leaflet.DomEvent.stopPropagation(e); handlers.current.onUnion?.(f.properties.code); } });
        },
      }).addTo(m);
      m.fitBounds(layer.getBounds(), { padding: [16, 16] });
      m.on("click", (e) => handlers.current.onPick?.(+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)));
      land.current = layer;
      dots.current = leaflet.layerGroup().addTo(m);
      map.current = m;
      setReady(true);
    });
    const watch = new ResizeObserver(() => map.current?.invalidateSize());
    if (box.current) watch.observe(box.current);
    return () => { gone = true; watch.disconnect(); map.current?.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    const m = map.current, leaflet = L.current;
    if (!ready || !m || !leaflet) return;
    tiles.current?.remove();
    tiles.current = base === "road"
      ? leaflet.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap contributors" })
      : base === "satellite"
        ? leaflet.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 18, attribution: "Imagery © Esri, Maxar, Earthstar Geographics" })
        : null;
    tiles.current?.addTo(m);
  }, [base, ready]);

  useEffect(() => {
    if (!ready || !land.current || !map.current) return;
    land.current.eachLayer((l) => {
      const code = (l as unknown as { feature: { properties: { code: string } } }).feature.properties.code;
      const el = (l as unknown as { getElement(): SVGElement | undefined }).getElement();
      el?.classList.toggle("on", code === union);
      el?.classList.toggle("dim", !!union && code !== union);
      if (code === union) map.current!.flyToBounds((l as unknown as { getBounds(): LatLngBounds }).getBounds(), { padding: [30, 30], duration: 0.5 });
    });
    if (!union && !zoomTo && moved.current) map.current.flyToBounds(land.current.getBounds(), { padding: [16, 16], duration: 0.5 });
  }, [union, ready, zoomTo]);

  useEffect(() => {
    const leaflet = L.current, group = dots.current;
    if (!ready || !leaflet || !group) return;
    group.clearLayers();
    for (const p of pins) {
      const icon = leaflet.divIcon({
        className: "", iconSize: [26, 26], iconAnchor: [13, 13],
        html: `<span class="pin ${p.tone}${p.id === selected ? " sel" : ""}" aria-hidden="true">${p.tone === "plain" ? "" : SIGN[p.tone]}</span>`,
      });
      const mk = leaflet.marker([p.lat, p.lng], { icon, alt: p.name, keyboard: true, zIndexOffset: p.id === selected ? 1000 : 0, interactive: !onPick });
      const tip = document.createElement("span");
      tip.textContent = p.label ? `${p.name}: ${p.label}` : p.name;
      mk.bindTooltip(tip, { direction: "top", offset: [0, -12], className: "pin-tip" });
      mk.on("click", (e) => { leaflet.DomEvent.stopPropagation(e); handlers.current.onSelect?.(p.id); });
      group.addLayer(mk);
    }
    if (picked) group.addLayer(leaflet.marker(picked, { icon: leaflet.divIcon({ className: "", iconSize: [30, 30], iconAnchor: [15, 15], html: '<span class="pin picked">+</span>' }), zIndexOffset: 2000, interactive: false }));
  }, [pins, selected, picked, ready, onPick]);

  useEffect(() => {
    const p = pins.find((x) => x.id === zoomTo);
    if (ready && p && map.current) {
      if (moved.current) {
        const m = map.current, zoom = Math.max(m.getZoom(), 14), low = m.getSize().x < 600 ? 110 : 0; // on phones the card covers the lower part
        m.flyTo(m.unproject(m.project([p.lat, p.lng], zoom).add([0, low]), zoom), zoom, { duration: 0.6 });
      }
      else map.current.setView([p.lat, p.lng], 16, { animate: false });
    }
    if (ready) moved.current = true;
  }, [zoomTo, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready && picked) map.current?.panTo(picked); }, [picked, ready]);

  return (
    <div className={`map base-${base}`}>
      <div ref={box} className="map-box" role="region" aria-label="কালীগঞ্জ উপজেলার বিদ্যালয় মানচিত্র" />
      <div className="base-switch" role="group" aria-label="মানচিত্রের ধরন">
        {(Object.keys(BASES) as Base[]).map((b) => <button key={b} type="button" aria-pressed={base === b} onClick={() => setBase(b)}>{BASES[b]}</button>)}
      </div>
    </div>
  );
}

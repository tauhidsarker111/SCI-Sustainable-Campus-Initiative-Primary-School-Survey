"use client";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { GeoJSON as GeoLayer, LatLngBounds, LayerGroup, Map as LMap, Marker, TileLayer } from "leaflet";
import unions from "@/data/unions.json";
import { SIGN, type Tone } from "@/lib/meta";

export type Pin = { id: string; name: string; union: string; lat: number; lng: number; tone: Tone | "plain"; label?: string; /** 0 small, 1 medium, 2 large school */ size?: number };
/** Colour strength (0 to 1) and a short second line for each union. */
export type Shade = Record<string, { level: number; note: string }>;
type Props = {
  pins: Pin[]; union?: string; selected?: string; onSelect?: (id: string) => void; onUnion?: (code: string) => void;
  /** Admin: click the map to choose a point. */
  onPick?: (lat: number, lng: number) => void; picked?: [number, number] | null; base?: Base; zoomTo?: string; shade?: Shade; onHover?: (code: string) => void;
};
/** Room for the info box and legend that lie over the map on phones. */
const room = (m: LMap) => (m.getSize().x < 600 ? { paddingTopLeft: [8, 118] as [number, number], paddingBottomRight: [8, 100] as [number, number] } : { padding: [18, 18] as [number, number] });
type Base = "plain" | "road" | "satellite";
const BASES: Record<Base, string> = { plain: "সাধারণ", road: "রাস্তা", satellite: "স্যাটেলাইট" };

export default function SchoolMap({ pins, union = "", selected, onSelect, onUnion, onPick, picked, base: initialBase = "plain", zoomTo, shade, onHover }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const L = useRef<typeof import("leaflet") | null>(null);
  const land = useRef<GeoLayer | null>(null);
  const dots = useRef<LayerGroup | null>(null);
  const tiles = useRef<TileLayer | null>(null);
  const markers = useRef(new Map<string, Marker>());
  const handlers = useRef({ onSelect, onUnion, onPick, onHover });
  const moved = useRef(false); // the first position is set at once, later ones fly there
  const [ready, setReady] = useState(false);
  const [base, setBase] = useState<Base>(initialBase);
  useEffect(() => { handlers.current = { onSelect, onUnion, onPick, onHover }; });

  useEffect(() => {
    let gone = false;
    import("leaflet").then((mod) => {
      if (gone || !box.current || map.current) return;
      const leaflet = (mod as unknown as { default?: typeof import("leaflet") }).default ?? mod;
      L.current = leaflet;
      // The wheel scrolls the page. It zooms the map only with Ctrl/Cmd or in full screen.
      box.current.addEventListener("wheel", (e) => { if (!e.ctrlKey && !e.metaKey && !document.fullscreenElement) e.stopPropagation(); }, { capture: true, passive: true });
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
          l.on("mouseover", () => handlers.current.onHover?.(f.properties.code));
          l.on("mouseout", () => handlers.current.onHover?.(""));
        },
      }).addTo(m);
      m.fitBounds(layer.getBounds(), room(m));
      const near = () => box.current?.classList.toggle("near", m.getZoom() >= 14);
      m.on("zoomend", near);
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
      if (code === union) map.current!.flyToBounds((l as unknown as { getBounds(): LatLngBounds }).getBounds(), { ...room(map.current!), duration: 0.5 });
    });
    if (!union && !zoomTo && moved.current) map.current.flyToBounds(land.current.getBounds(), { ...room(map.current), duration: 0.5 });
  }, [union, ready, zoomTo]);

  useEffect(() => {
    const leaflet = L.current, group = dots.current;
    if (!ready || !leaflet || !group) return;
    group.clearLayers();
    markers.current.clear();
    let i = 0;
    for (const p of pins) {
      const icon = leaflet.divIcon({
        className: "", iconSize: [26, 26], iconAnchor: [13, 13],
        html: `<span class="pin s${p.size ?? 1} ${p.tone}" style="--i:${i++ % 40}" aria-hidden="true">${p.tone === "plain" ? "" : SIGN[p.tone]}</span>`,
      });
      const mk = leaflet.marker([p.lat, p.lng], { icon, alt: p.name, keyboard: true, interactive: !onPick });
      markers.current.set(p.id, mk);
      const tip = document.createElement("span");
      tip.textContent = p.label ? `${p.name}: ${p.label}` : p.name;
      mk.bindTooltip(tip, { direction: "top", offset: [0, -12], className: "pin-tip" });
      mk.on("click", (e) => { leaflet.DomEvent.stopPropagation(e); handlers.current.onSelect?.(p.id); });
      group.addLayer(mk);
      const name = document.createElement("em"); // shown when the map is close enough
      name.textContent = p.name.replace(/সরকারি প্রাথমিক বিদ্যালয়.*/, "").trim();
      mk.getElement()?.append(name);
    }
    if (picked) group.addLayer(leaflet.marker(picked, { icon: leaflet.divIcon({ className: "", iconSize: [30, 30], iconAnchor: [15, 15], html: '<span class="pin picked">+</span>' }), zIndexOffset: 2000, interactive: false }));
  }, [pins, picked, ready, onPick]);

  useEffect(() => {
    markers.current.forEach((mk, id) => {
      mk.getElement()?.querySelector(".pin")?.classList.toggle("sel", id === selected);
      mk.setZIndexOffset(id === selected ? 1000 : 0);
    });
  }, [selected, pins, picked, ready]);

  useEffect(() => {
    if (!ready || !land.current) return;
    land.current.eachLayer((l) => {
      const { code, bn: name } = (l as unknown as { feature: { properties: { code: string; bn: string } } }).feature.properties;
      const s = shade?.[code], el = (l as unknown as { getElement(): SVGElement | undefined }).getElement();
      if (s) el?.style.setProperty("--fill", `color-mix(in oklab, #7fae4b ${Math.round(s.level * 100)}%, #e6f0d3)`);
      const text = document.createElement("span"), note = document.createElement("small");
      text.textContent = name;
      if (s?.note) { note.textContent = s.note; text.append(note); }
      l.setTooltipContent(text);
    });
  }, [shade, ready]);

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
      <div className="tools" role="group" aria-label="মানচিত্র নিয়ন্ত্রণ">
        <button type="button" onClick={() => land.current && map.current && map.current.flyToBounds(land.current.getBounds(), { ...room(map.current), duration: 0.6 })}>পুরো উপজেলা</button>
        <button type="button" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : box.current?.closest<HTMLElement>("[data-full]")?.requestFullscreen())} className="full">বড় পর্দা</button>
      </div>
      <div className="base-switch" role="group" aria-label="মানচিত্রের ধরন">
        {(Object.keys(BASES) as Base[]).map((b) => <button key={b} type="button" aria-pressed={base === b} onClick={() => setBase(b)}>{BASES[b]}</button>)}
      </div>
    </div>
  );
}

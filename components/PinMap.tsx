"use client";
import SchoolMap, { type Pin } from "./SchoolMap";
/** Small map on a school's own page. */
export default function PinMap({ pin }: { pin: Pin }) {
  return <SchoolMap pins={[pin]} selected={pin.id} zoomTo={pin.id} base="satellite" />;
}

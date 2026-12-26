import s from "./map.module.css";

export type Point = { latitude: number; longitude: number };
export type Pin = Point & { key: string; name: string; initials: string; image?: string | null; count: number; open: boolean };
export type MapProps = { pins: Pin[]; selected: string | null; user: Point | null; locale: string; initial: string; you: string; recenter: number; route: [number, number][] | null; onSelect: (key: string) => void };

export function pinElement(tag: "div" | "button", pin: Pin, selected: boolean) {
  const element = document.createElement(tag);
  element.className = [s.pin, selected ? s.pinOn : "", pin.open ? s.pinOpen : ""].join(" ");
  element.setAttribute("aria-label", `${pin.name} (${pin.count})`);
  const face = document.createElement("span");
  if (pin.image) face.style.backgroundImage = `url("${pin.image}")`;
  else face.textContent = pin.initials;
  const badge = document.createElement("b");
  badge.textContent = String(pin.count);
  element.append(face, badge);
  if (selected) {
    const label = document.createElement("em");
    label.textContent = pin.name;
    element.append(label);
  }
  return element;
}

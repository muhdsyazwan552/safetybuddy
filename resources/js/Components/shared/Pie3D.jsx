import React, { useState } from "react";
import shade from "./shade";

const CX = 200;
const CY = 115;
const RX = 170;
const RY = 100;
const DEPTH = 30;

const point = (angle, scale = 1) => [CX + RX * scale * Math.cos(angle), CY + RY * scale * Math.sin(angle)];

function slicePath(start, end, hole) {
  const rx = RX * hole;
  const ry = RY * hole;
  // a single arc cannot draw a full circle, so a 100% slice is two halves (the hole runs the other way)
  if (end - start >= Math.PI * 2 - 0.0001) {
    const ring = `M ${CX - RX} ${CY} a ${RX} ${RY} 0 1 0 ${RX * 2} 0 a ${RX} ${RY} 0 1 0 ${-RX * 2} 0 Z`;
    return hole ? `${ring} M ${CX - rx} ${CY} a ${rx} ${ry} 0 1 1 ${rx * 2} 0 a ${rx} ${ry} 0 1 1 ${-rx * 2} 0 Z` : ring;
  }
  const large = end - start > Math.PI ? 1 : 0;
  const [x1, y1] = point(start);
  const [x2, y2] = point(end);
  if (!hole) return `M ${CX} ${CY} L ${x1} ${y1} A ${RX} ${RY} 0 ${large} 1 ${x2} ${y2} Z`;
  const [x3, y3] = point(end, hole);
  const [x4, y4] = point(start, hole);
  return `M ${x1} ${y1} A ${RX} ${RY} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${rx} ${ry} 0 ${large} 0 ${x4} ${y4} Z`;
}

/**
 * Tilted pie with depth. data: [{ name, value, color, side? }] where side is the darker colour of the edge.
 * hole (0-1) makes a ring, with center = [big text, small text] written inside it.
 * dark = slices blend from their colour down to a 15% darker shade.
 */
export default function Pie3D({ data, hole = 0, center = null, legend = true, format = (value) => value, emptyText = "No evaluation data available", dark = false }) {
  const gradientId = (color) => `pie3d-${color.slice(1)}`;
  const [active, setActive] = useState(null);
  const total = data.reduce((sum, item) => sum + item.value, 0);

  let angle = -Math.PI / 2;
  const slices = data
    .filter((item) => item.value > 0)
    .map((item) => {
      const start = angle;
      angle += (item.value / total) * Math.PI * 2;
      return { ...item, side: item.side ?? shade(item.color, -0.35), start, end: angle, share: item.value / total };
    });

  // the hovered slice slides out from the middle
  const lift = (slice) => {
    if (active !== slice.name || slices.length < 2) return "translate(0 0)";
    const middle = (slice.start + slice.end) / 2;
    return `translate(${Math.cos(middle) * 10} ${Math.sin(middle) * 6})`;
  };
  const hover = (name) => ({ onMouseEnter: () => setActive(name), onMouseLeave: () => setActive(null) });

  if (total === 0) {
    return <p className="flex h-[300px] items-center justify-center text-gray-500">{emptyText}</p>;
  }

  return (
    <div>
      <div className="flex h-[300px] items-center justify-center">
        <svg viewBox="0 0 400 270" className="h-full w-full max-w-[440px]" role="img"
          aria-label={slices.map((s) => `${s.name} ${Math.round(s.share * 100)}%`).join(", ")}>
          <defs>
            {dark && slices.map((s) => (
              <linearGradient key={s.name} id={gradientId(s.color)} gradientUnits="userSpaceOnUse" x1={CX - RX * 0.4} y1={CY - RY} x2={CX + RX * 0.4} y2={CY + RY}>
                <stop offset="0%" stopColor={s.color} />
                <stop offset="100%" stopColor={shade(s.color, -0.15)} />
              </linearGradient>
            ))}
            <radialGradient id="pie3d-shine" gradientUnits="userSpaceOnUse" cx={CX - 60} cy={CY - 50} r={RX * 1.4}>
              <stop offset="0%" stopColor="#fff" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <filter id="pie3d-blur" x="-20%" y="-50%" width="140%" height="200%">
              <feGaussianBlur stdDeviation="8" />
            </filter>
          </defs>
          <ellipse cx={CX} cy={CY + DEPTH + 8} rx={RX} ry={RY} fill="#000" opacity="0.18" filter="url(#pie3d-blur)" />

          {/* the thickness: the same slices stacked downwards in a darker colour */}
          {Array.from({ length: DEPTH }, (_, i) => DEPTH - i).map((offset) => (
            <g key={offset} transform={`translate(0 ${offset})`}>
              {slices.map((s) => <path key={s.name} d={slicePath(s.start, s.end, hole)} fill={s.side} transform={lift(s)} />)}
            </g>
          ))}

          {slices.map((s) => (
            <g key={s.name} transform={lift(s)} {...hover(s.name)}>
              <title>{`${s.name}: ${format(s.value)}`}</title>
              <path d={slicePath(s.start, s.end, hole)} fill={dark ? `url(#${gradientId(s.color)})` : s.color} stroke="#fff" strokeWidth="1" />
              <path d={slicePath(s.start, s.end, hole)} fill="url(#pie3d-shine)" opacity={dark ? 0.5 : 1} />
            </g>
          ))}

          {slices.filter((s) => s.share >= 0.07).map((s) => {
            const [x, y] = point((s.start + s.end) / 2, hole ? (1 + hole) / 2 : slices.length < 2 ? 0 : 0.62);
            return (
              <text key={s.name} x={x} y={y} transform={lift(s)} textAnchor="middle" dominantBaseline="middle"
                className="pointer-events-none fill-white text-[15px] font-bold">
                {Math.round(s.share * 100)}%
              </text>
            );
          })}

          {center && (
            <g className="pointer-events-none" textAnchor="middle">
              <text x={CX} y={CY + 10} className="fill-gray-800 text-[34px] font-bold">{center[0]}</text>
              <text x={CX} y={CY + 30} className="fill-gray-500 text-[13px]">{center[1]}</text>
            </g>
          )}
        </svg>
      </div>

      {legend && <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-gray-600 sm:text-sm">
        {data.map((item) => (
          <li key={item.name} className="flex items-center gap-2 whitespace-nowrap" {...hover(item.name)}>
            <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-sm" style={dark ? { backgroundImage: `linear-gradient(180deg, ${item.color}, ${shade(item.color, -0.15)})` } : { backgroundColor: item.color }} />
            {item.name}
            <b className="tabular-nums text-ink-900">{format(item.value)} ({Math.round((item.value / total) * 100)}%)</b>
          </li>
        ))}
      </ul>}
    </div>
  );
}

import React from "react";
import shade from "./shade";

/**
 * Recharts bar shape with a lit top and a darker right side.
 * Use as <Bar shape={<Bar3D top="#.." side="#.." />} fill="#.." />.
 * In a stack each segment covers the top of the one below, so only the highest top stays visible.
 * Without top / side they are worked out from fill. Also usable directly inside a hand-drawn <svg>.
 * dark = the front face blends from the fill colour down to a 15% darker shade.
 */
export default function Bar3D({ x, y, width, height, fill, top = shade(fill, 0.4), side = shade(fill, -0.35), depth = Math.min(12, width * 0.25), dark = false }) {
  if (!(height > 0) || !(width > 0)) return null;
  const right = x + width;
  const id = dark ? `bar3d-${fill.slice(1)}` : null;

  return (
    <g>
      {dark && (
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={fill} />
            <stop offset="100%" stopColor={shade(fill, -0.15)} />
          </linearGradient>
        </defs>
      )}
      <rect x={x} y={y} width={width} height={height} fill={dark ? `url(#${id})` : fill} />
      <path d={`M ${x} ${y} l ${depth} ${-depth} h ${width} l ${-depth} ${depth} Z`} fill={top} />
      <path d={`M ${right} ${y} l ${depth} ${-depth} v ${height} l ${-depth} ${depth} Z`} fill={side} />
    </g>
  );
}

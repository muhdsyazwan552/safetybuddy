/** A #rrggbb colour mixed towards white (amount > 0) or black (amount < 0), for the faces of 3D charts. */
export default function shade(hex, amount) {
  const target = amount > 0 ? 255 : 0;
  const part = (start) => {
    const value = parseInt(hex.slice(start, start + 2), 16);
    return Math.round(value + (target - value) * Math.abs(amount)).toString(16).padStart(2, "0");
  };
  return `#${part(1)}${part(3)}${part(5)}`;
}

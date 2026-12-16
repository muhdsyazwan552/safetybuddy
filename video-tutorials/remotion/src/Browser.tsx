import React from "react";
import { Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Box, COLORS, WEB_VIEWPORT } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.16, 1, 0.3, 1);
const BAR = 52; // window title bar height

/** Where the camera ends up: zoom toward the target while the screenshot still fills the window. */
function camera(box: Box | null, W: number, H: number, maxZoom: number) {
  if (!box) return { s: 1, tx: 0, ty: 0 };
  const k = W / WEB_VIEWPORT.width;
  const s = Math.max(1, Math.min(maxZoom, (W * 0.6) / (box.w * k), (H * 0.5) / (box.h * k)));
  const cx = (box.x + box.w / 2) * k;
  const cy = (box.y + box.h / 2) * k;
  const tx = Math.min(0, Math.max(W - W * s, W / 2 - cx * s));
  const ty = Math.min(0, Math.max(H - H * s, H / 2 - cy * s));
  return { s, tx, ty };
}

/** A mouse pointer, tip at (0, 0). */
const Pointer: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size * 1.5} viewBox="0 0 20 30" style={{ display: "block", filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.45))" }}>
    <path d="M1 1 L1 23 L6.5 17.5 L10.5 27 L14 25.5 L10 16.5 L18 16.5 Z" fill="#FFFFFF" stroke={COLORS.ink} strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

type Props = {
  image: string; // path under public/, e.g. frames/<slug>/01.png
  box: Box | null;
  width: number; // window width in video px
  tapAt: number; // frame of the click
  tap?: boolean;
};

/** A browser window with the screenshot inside, a camera move, a pulsing highlight and a mouse click. */
export const Browser: React.FC<Props> = ({ image, box, width, tapAt, tap = true }) => {
  const frame = useCurrentFrame();
  const W = width;
  const H = Math.round((W * WEB_VIEWPORT.height) / WEB_VIEWPORT.width);
  const k = W / WEB_VIEWPORT.width;

  const cam = camera(box, W, H, tap ? 1.9 : 1.45);
  const p = interpolate(frame, [6, 30], [0, 1], { ...clamp, easing: ease });
  const s = 1 + (cam.s - 1) * p;
  const tx = cam.tx * p;
  const ty = cam.ty * p;

  const ringIn = interpolate(frame, [14, 24], [0, 1], { ...clamp, easing: ease });
  const pulse = (Math.sin((frame - 14) / 4.5) + 1) / 2;
  const pad = 8 * k;
  const r = box ? { x: box.x * k - pad, y: box.y * k - pad, w: box.w * k + pad * 2, h: box.h * k + pad * 2 } : null;
  const radius = 10 * k;

  // pointer: glides in from the lower right, clicks, stays
  const target = r ? { x: r.x + r.w / 2, y: r.y + r.h / 2 } : { x: 0, y: 0 };
  const glide = interpolate(frame, [tapAt - 24, tapAt - 2], [0, 1], { ...clamp, easing: ease });
  const pointerOpacity = interpolate(frame, [tapAt - 24, tapAt - 16], [0, 1], clamp);
  const press = interpolate(frame, [tapAt - 2, tapAt + 2, tapAt + 8], [1, 0.85, 1], clamp);
  const ripple = interpolate(frame, [tapAt, tapAt + 20], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const px = target.x + (1 - glide) * 220;
  const py = target.y + (1 - glide) * 160;
  const pointer = 30 / s; // the same size on screen while zoomed

  return (
    <div
      style={{
        width: W,
        borderRadius: 20,
        overflow: "hidden",
        background: "#1F2530",
        boxShadow: "0 40px 90px rgba(0,0,0,0.55), 0 0 0 2px rgba(255,255,255,0.08)",
      }}
    >
      <div style={{ height: BAR, display: "flex", alignItems: "center", gap: 10, padding: "0 20px" }}>
        {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
          <div key={c} style={{ width: 14, height: 14, borderRadius: 7, background: c }} />
        ))}
        <div
          style={{
            marginLeft: 18,
            flex: 1,
            maxWidth: 520,
            height: 30,
            borderRadius: 15,
            background: "rgba(255,255,255,0.08)",
            color: COLORS.muted,
            fontSize: 17,
            fontWeight: 500,
            display: "flex",
            alignItems: "center",
            padding: "0 16px",
          }}
        >
          Safety Buddy
        </div>
      </div>
      <div style={{ position: "relative", width: W, height: H, overflow: "hidden", background: "#F3F4F6" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${s})` }}>
          <Img src={staticFile(image)} style={{ width: W, height: H, display: "block" }} />

          {r && (
            <>
              <div style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: radius, boxShadow: `0 0 0 4000px rgba(11,15,20,${0.38 * ringIn})` }} />
              <div
                style={{
                  position: "absolute",
                  left: r.x,
                  top: r.y,
                  width: r.w,
                  height: r.h,
                  borderRadius: radius,
                  border: `${4 / s}px solid ${COLORS.yellow}`,
                  opacity: ringIn,
                  boxShadow: `0 0 ${(14 + 18 * pulse) / s}px ${(3 + 6 * pulse) / s}px rgba(247,211,26,${0.55 + 0.35 * pulse})`,
                }}
              />
            </>
          )}

          {r && tap && (
            <>
              <div
                style={{
                  position: "absolute",
                  left: target.x - (50 / s) * ripple,
                  top: target.y - (50 / s) * ripple,
                  width: (100 / s) * ripple,
                  height: (100 / s) * ripple,
                  borderRadius: "50%",
                  border: `${4 / s}px solid rgba(255,255,255,${0.9 * (1 - ripple)})`,
                  background: `rgba(247,211,26,${0.3 * (1 - ripple)})`,
                }}
              />
              <div style={{ position: "absolute", left: px, top: py, opacity: pointerOpacity, transform: `scale(${press})`, transformOrigin: "0 0" }}>
                <Pointer size={pointer} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

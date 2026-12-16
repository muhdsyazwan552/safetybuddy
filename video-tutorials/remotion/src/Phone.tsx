import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Box, COLORS, VIEWPORT } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.16, 1, 0.3, 1);

/** Where the camera ends up: zoom toward the target while the screenshot still fills the screen. */
function camera(box: Box | null, W: number, H: number, maxZoom: number) {
  if (!box) return { s: 1, tx: 0, ty: 0 };
  const k = W / VIEWPORT.width; // css px -> screen px
  const bw = box.w * k;
  const bh = box.h * k;
  const s = Math.max(1, Math.min(maxZoom, (W * 0.78) / bw, (H * 0.42) / bh));
  const cx = (box.x + box.w / 2) * k;
  const cy = (box.y + box.h / 2) * k;
  const tx = Math.min(0, Math.max(W - W * s, W / 2 - cx * s));
  const ty = Math.min(0, Math.max(H - H * s, H / 2 - cy * s));
  return { s, tx, ty };
}

type Props = {
  image: string; // path under public/, e.g. frames/<slug>/01.png
  box: Box | null;
  circle?: boolean;
  width: number; // screen width in video px
  tapAt: number; // frame of the tap; ring and finger work around it
  tap?: boolean;
};

/** A phone with the screenshot inside, a camera move, a pulsing highlight and a finger tap. */
export const Phone: React.FC<Props> = ({ image, box, circle, width, tapAt, tap = true }) => {
  const frame = useCurrentFrame();
  const W = width;
  const H = Math.round((W * VIEWPORT.height) / VIEWPORT.width);
  const k = W / VIEWPORT.width;
  const bezel = 16;

  const cam = camera(box, W, H, tap ? 1.45 : 1.25);
  const p = interpolate(frame, [6, 28], [0, 1], { ...clamp, easing: ease });
  const s = 1 + (cam.s - 1) * p;
  const tx = cam.tx * p;
  const ty = cam.ty * p;

  // highlight
  const ringIn = interpolate(frame, [14, 24], [0, 1], { ...clamp, easing: ease });
  const pulse = (Math.sin((frame - 14) / 4.5) + 1) / 2; // 0..1
  const pad = 10 * k;
  const r = box ? { x: box.x * k - pad, y: box.y * k - pad, w: box.w * k + pad * 2, h: box.h * k + pad * 2 } : null;
  const radius = circle && r ? Math.max(r.w, r.h) : 18 * k;

  // finger: glides in, presses, lifts
  const target = r ? { x: r.x + r.w / 2, y: r.y + r.h / 2 } : { x: 0, y: 0 };
  const glide = interpolate(frame, [tapAt - 22, tapAt - 2], [0, 1], { ...clamp, easing: ease });
  const fingerOpacity = interpolate(frame, [tapAt - 22, tapAt - 14, tapAt + 22, tapAt + 30], [0, 1, 1, 0], clamp);
  const press = interpolate(frame, [tapAt - 2, tapAt + 2, tapAt + 8], [1, 0.78, 1], clamp);
  const ripple = interpolate(frame, [tapAt, tapAt + 20], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const fx = target.x + (1 - glide) * 150;
  const fy = target.y + (1 - glide) * 260;
  const finger = 64 / s; // keep the finger the same size on screen while zoomed

  return (
    <div
      style={{
        width: W + bezel * 2,
        height: H + bezel * 2,
        borderRadius: 78,
        padding: bezel,
        background: "linear-gradient(160deg, #3A4452 0%, #0B0F14 55%, #222A36 100%)",
        boxShadow: "0 40px 90px rgba(0,0,0,0.55), 0 0 0 2px rgba(255,255,255,0.08) inset",
      }}
    >
      <div style={{ position: "relative", width: W, height: H, borderRadius: 62, overflow: "hidden", background: "#F3F4F6" }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: W,
            height: H,
            transformOrigin: "0 0",
            transform: `translate(${tx}px, ${ty}px) scale(${s})`,
          }}
        >
          <Img src={staticFile(image)} style={{ width: W, height: H, display: "block" }} />

          {r && (
            <>
              {/* dim everything except the target */}
              <div
                style={{
                  position: "absolute",
                  left: r.x,
                  top: r.y,
                  width: r.w,
                  height: r.h,
                  borderRadius: radius,
                  boxShadow: `0 0 0 4000px rgba(11,15,20,${0.38 * ringIn})`,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  left: r.x,
                  top: r.y,
                  width: r.w,
                  height: r.h,
                  borderRadius: radius,
                  border: `${6 / s}px solid ${COLORS.yellow}`,
                  opacity: ringIn,
                  boxShadow: `0 0 ${(18 + 22 * pulse) / s}px ${(4 + 8 * pulse) / s}px rgba(247,211,26,${0.55 + 0.35 * pulse})`,
                }}
              />
            </>
          )}

          {r && tap && (
            <>
              <div
                style={{
                  position: "absolute",
                  left: target.x - (90 / s) * ripple,
                  top: target.y - (90 / s) * ripple,
                  width: (180 / s) * ripple,
                  height: (180 / s) * ripple,
                  borderRadius: "50%",
                  border: `${5 / s}px solid rgba(255,255,255,${0.9 * (1 - ripple)})`,
                  background: `rgba(247,211,26,${0.25 * (1 - ripple)})`,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  left: fx - finger / 2,
                  top: fy - finger / 2,
                  width: finger,
                  height: finger,
                  borderRadius: "50%",
                  background: "rgba(255,255,255,0.88)",
                  border: `${4 / s}px solid ${COLORS.ink}`,
                  boxShadow: `0 ${8 / s}px ${24 / s}px rgba(0,0,0,0.45)`,
                  opacity: fingerOpacity,
                  transform: `scale(${press})`,
                }}
              />
            </>
          )}
        </div>
        <AbsoluteFill style={{ pointerEvents: "none", borderRadius: 62, boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.12)" }} />
      </div>
    </div>
  );
};

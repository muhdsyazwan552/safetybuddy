import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Phone } from "./Phone";
import { Browser } from "./Browser";
import { COLORS, Step, fontFamily } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.16, 1, 0.3, 1);

export const Background: React.FC = () => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(1200px 700px at 50% -10%, rgba(247,211,26,0.22), transparent 60%), linear-gradient(180deg, ${COLORS.ink} 0%, ${COLORS.inkDeep} 100%)`,
    }}
  />
);

export const Brand: React.FC<{ role: string }> = ({ role }) => (
  <div style={{ position: "absolute", left: 80, top: 70, display: "flex", alignItems: "center", gap: 18 }}>
    <Img src={staticFile("sbc-logo.png")} style={{ width: 64, height: 64, objectFit: "contain" }} />
    <span style={{ color: COLORS.muted, fontSize: 30, fontWeight: 700, letterSpacing: 2 }}>{role.toUpperCase()} GUIDE</span>
  </div>
);

/** Thin progress line: one segment per action. */
const Progress: React.FC<{ done: number; total: number }> = ({ done, total }) => (
  <div style={{ position: "absolute", left: 80, right: 80, bottom: 64, display: "flex", gap: 8 }}>
    {Array.from({ length: total }).map((_, i) => (
      <div key={i} style={{ flex: 1, height: 8, borderRadius: 4, background: i < done ? COLORS.yellow : "rgba(255,255,255,0.14)" }} />
    ))}
  </div>
);

export const StepScene: React.FC<{ step: Step; index: number; slug: string; role: string; actions: number; web?: boolean }> = ({ step, index, slug, role, actions, web }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const textIn = spring({ frame: frame - 4, fps, config: { damping: 200 } });
  const isFinal = Boolean(step.final);
  const tapAt = 48;

  if (web) {
    // landscape: the words on the left, the browser window on the right
    return (
      <AbsoluteFill style={{ fontFamily }}>
        <Background />
        <Brand role={role} />
        <div style={{ position: "absolute", left: 80, top: 210, width: 520, opacity: textIn, translate: `0px ${(1 - textIn) * 30}px` }}>
          <div
            style={{
              display: "inline-block",
              borderRadius: 999,
              padding: "8px 22px",
              background: isFinal ? "#10B981" : COLORS.yellow,
              color: isFinal ? "#FFFFFF" : COLORS.ink,
              fontSize: 26,
              fontWeight: 800,
              letterSpacing: 1,
            }}
          >
            {isFinal ? "DONE" : `STEP ${index + 1} OF ${actions}`}
          </div>
          <div style={{ marginTop: 24, color: COLORS.text, fontSize: 62, fontWeight: 800, lineHeight: 1.06, letterSpacing: -1 }}>{step.caption}</div>
          {step.sub && <div style={{ marginTop: 20, color: COLORS.muted, fontSize: 32, fontWeight: 500, lineHeight: 1.3 }}>{step.sub}</div>}
        </div>
        <div style={{ position: "absolute", left: 660, top: 140 }}>
          <Browser image={`frames/${slug}/${step.image}`} box={step.box} width={1180} tapAt={tapAt} tap={!isFinal && !step.noTap} />
        </div>
        <Progress total={actions} done={isFinal ? actions : index + (frame >= tapAt ? 1 : 0)} />
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ fontFamily }}>
      <Background />
      <Brand role={role} />

      <div
        style={{
          position: "absolute",
          left: 80,
          right: 80,
          top: 170,
          height: 400,
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-start",
          opacity: textIn,
          translate: `0px ${(1 - textIn) * 30}px`,
        }}
      >
        <div
          style={{
            alignSelf: "flex-start",
            borderRadius: 999,
            padding: "10px 26px",
            background: isFinal ? "#10B981" : COLORS.yellow,
            color: isFinal ? "#FFFFFF" : COLORS.ink,
            fontSize: 32,
            fontWeight: 800,
            letterSpacing: 1,
          }}
        >
          {isFinal ? "DONE" : `STEP ${index + 1} OF ${actions}`}
        </div>
        <div style={{ marginTop: 26, color: COLORS.text, fontSize: 84, fontWeight: 800, lineHeight: 1.04, letterSpacing: -1.5 }}>
          {step.caption}
        </div>
        {step.sub && <div style={{ marginTop: 20, color: COLORS.muted, fontSize: 44, fontWeight: 500, lineHeight: 1.25 }}>{step.sub}</div>}
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, top: 590, display: "flex", justifyContent: "center" }}>
        <Phone image={`frames/${slug}/${step.image}`} box={step.box} circle={step.circle} width={540} tapAt={tapAt} tap={!isFinal && !step.noTap} />
      </div>

      <Progress total={actions} done={isFinal ? actions : index + (frame >= tapAt ? 1 : 0)} />
    </AbsoluteFill>
  );
};

export const Intro: React.FC<{ role: string; title: string; summary: string; actions: number }> = ({ role, title, summary, actions }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = spring({ frame, fps, config: { damping: 200 } });
  const b = spring({ frame: frame - 8, fps, config: { damping: 200 } });
  const c = spring({ frame: frame - 16, fps, config: { damping: 200 } });

  return (
    <AbsoluteFill style={{ fontFamily }}>
      <Background />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center" }}>
      <Img src={staticFile("sbc-logo.png")} style={{ width: 220, height: 220, objectFit: "contain", scale: String(0.8 + 0.2 * a), opacity: a }} />
      <div style={{ marginTop: 60, color: COLORS.yellow, fontSize: 40, fontWeight: 800, letterSpacing: 4, opacity: b }}>{role.toUpperCase()} GUIDE</div>
      <div
        style={{ marginTop: 24, padding: "0 90px", color: COLORS.text, fontSize: 112, fontWeight: 800, lineHeight: 1.02, letterSpacing: -2, opacity: b, translate: `0px ${(1 - b) * 40}px` }}
      >
        {title}
      </div>
      <div style={{ marginTop: 40, color: COLORS.muted, fontSize: 46, fontWeight: 500, opacity: c }}>
        {summary}
        {actions ? ` · ${actions} steps` : ""}
      </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Outro: React.FC<{ tips: [string, string][] }> = ({ tips }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const wide = width > height; // landscape: the tips side by side
  const items = tips;

  return (
    <AbsoluteFill style={{ fontFamily }}>
      <Background />
      <AbsoluteFill style={{ padding: "0 80px", justifyContent: "center" }}>
      <div style={{ color: COLORS.yellow, fontSize: 40, fontWeight: 800, letterSpacing: 4 }}>GOOD TO KNOW</div>
      <div style={{ marginTop: 50, display: "flex", flexDirection: wide ? "row" : "column", gap: 34 }}>
        {items.map(([h, t], i) => {
          const s = spring({ frame: frame - 6 - i * 8, fps, config: { damping: 200 } });
          return (
            <div
              key={h}
              style={{ flex: wide ? 1 : undefined, borderRadius: 36, padding: "40px 44px", background: "rgba(255,255,255,0.06)", border: "2px solid rgba(255,255,255,0.1)", opacity: s, translate: `${(1 - s) * 60}px 0px` }}
            >
              <div style={{ color: COLORS.text, fontSize: 56, fontWeight: 800 }}>{h}</div>
              <div style={{ marginTop: 12, color: COLORS.muted, fontSize: 44, fontWeight: 500, lineHeight: 1.25 }}>{t}</div>
            </div>
          );
        })}
      </div>
      <div
        style={{
          marginTop: 70,
          color: COLORS.muted,
          fontSize: 40,
          fontWeight: 700,
          opacity: interpolate(frame, [40, 60], [0, 1], { ...clamp, easing: ease }),
        }}
      >
        More guides: Help centre → FAQ
      </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { Background, Brand, Intro, Outro } from "./Scenes";
import { COLORS, FADE, INTRO, OUTRO, fontFamily } from "./theme";

// "Status words explained": a drawn explainer (no screen recording), landscape 1920x1080.
// The words follow the General tab of the FAQ (resources/js/Pages/PublicWeb/faqContent.js).

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.16, 1, 0.3, 1);
const SCENE = 270; // 9 s each
export const STATUS_WORDS_DURATION = INTRO + 3 * SCENE + OUTRO - 4 * FADE;

const TONE = {
  amber: { bg: "rgba(247,211,26,0.16)", fg: COLORS.yellow },
  blue: { bg: "rgba(96,165,250,0.18)", fg: "#93C5FD" },
  green: { bg: "rgba(16,185,129,0.2)", fg: "#6EE7B7" },
  red: { bg: "rgba(248,113,113,0.2)", fg: "#FCA5A5" },
  grey: { bg: "rgba(170,180,194,0.16)", fg: COLORS.muted },
  gold: { bg: "rgba(234,179,8,0.22)", fg: "#FDE047" },
  silver: { bg: "rgba(226,232,240,0.18)", fg: "#E2E8F0" },
  bronze: { bg: "rgba(217,119,6,0.22)", fg: "#FDBA74" },
};
type Tone = keyof typeof TONE;

const useIn = (delay: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping: 200 } });
};

const Pill: React.FC<{ tone: Tone; children: React.ReactNode; size?: number }> = ({ tone, children, size = 30 }) => (
  <span style={{ display: "inline-block", borderRadius: 999, padding: `${size * 0.3}px ${size * 0.75}px`, background: TONE[tone].bg, color: TONE[tone].fg, fontSize: size, fontWeight: 800, whiteSpace: "nowrap" }}>
    {children}
  </span>
);

/** A status card: the word as it appears on screen, who sets it, what it means. */
const Card: React.FC<{ tone: Tone; word: string; who?: string; text: string; delay: number; width?: number }> = ({ tone, word, who, text, delay, width = 470 }) => {
  const s = useIn(delay);
  return (
    <div style={{ width, borderRadius: 32, padding: "34px 36px", background: "rgba(255,255,255,0.05)", border: "2px solid rgba(255,255,255,0.1)", opacity: s, translate: `0px ${(1 - s) * 40}px` }}>
      <Pill tone={tone}>{word}</Pill>
      {who && <div style={{ marginTop: 22, color: COLORS.muted, fontSize: 24, fontWeight: 800, letterSpacing: 2 }}>{who.toUpperCase()}</div>}
      <div style={{ marginTop: who ? 8 : 22, color: COLORS.text, fontSize: 32, fontWeight: 600, lineHeight: 1.3 }}>{text}</div>
    </div>
  );
};

const Arrow: React.FC<{ delay: number }> = ({ delay }) => {
  const s = useIn(delay);
  return <div style={{ color: COLORS.yellow, fontSize: 64, fontWeight: 800, opacity: s, alignSelf: "center", padding: "0 10px" }}>→</div>;
};

/** The heading of a scene, under the brand line. */
const Head: React.FC<{ n: number; title: string; sub: string }> = ({ n, title, sub }) => {
  const s = useIn(2);
  return (
    <div style={{ position: "absolute", left: 120, top: 190, right: 120, opacity: s, translate: `0px ${(1 - s) * 30}px` }}>
      <Pill tone="amber" size={26}>{`${n} OF 3`}</Pill>
      <div style={{ marginTop: 20, color: COLORS.text, fontSize: 70, fontWeight: 800, letterSpacing: -1 }}>{title}</div>
      <div style={{ marginTop: 10, color: COLORS.muted, fontSize: 34, fontWeight: 500 }}>{sub}</div>
    </div>
  );
};

const Frame: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ fontFamily }}>
    <Background />
    <Brand role="General" />
    {children}
  </AbsoluteFill>
);

const Records: React.FC = () => {
  const frame = useCurrentFrame();
  const back = interpolate(frame, [150, 175], [0, 1], { ...clamp, easing: ease });
  return (
    <Frame>
      <Head n={1} title="Toolbox talks, inspections and visits" sub="Every record goes through two checks before it is final." />
      <div style={{ position: "absolute", left: 120, top: 470, display: "flex" }}>
        <Card tone="amber" word="Pending verification" who="Inspector submitted" text="The Supervisor has not checked it yet." delay={20} />
        <Arrow delay={45} />
        <Card tone="blue" word="Verified" who="Supervisor checked" text="Now waiting for the Manager." delay={55} />
        <Arrow delay={80} />
        <Card tone="green" word="Approved" who="Manager approved" text="Final. Download it as a PDF." delay={90} />
      </div>
      <div style={{ position: "absolute", left: 120, top: 830, display: "flex", alignItems: "center", gap: 28, opacity: back, translate: `0px ${(1 - back) * 30}px` }}>
        <Pill tone="red" size={34}>Returned</Pill>
        <span style={{ color: COLORS.text, fontSize: 36, fontWeight: 600 }}>Sent back with a comment. Fix it and submit again.</span>
      </div>
    </Frame>
  );
};

const Contractors: React.FC = () => (
  <Frame>
    <Head n={2} title="Contractors" sub="One status for the company, one for each worker." />
    <div style={{ position: "absolute", left: 120, top: 470, display: "flex", gap: 70 }}>
      <div>
        <div style={{ color: COLORS.muted, fontSize: 26, fontWeight: 800, letterSpacing: 2, marginBottom: 18 }}>CONTRACTOR COMPANY</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <Card tone="green" word="Active" text="The leader agreed to every Safety Passport rule." delay={20} width={520} />
          <Card tone="grey" word="Inactive" text="Not every rule is agreed yet." delay={40} width={520} />
        </div>
      </div>
      <div>
        <div style={{ color: COLORS.muted, fontSize: 26, fontWeight: 800, letterSpacing: 2, marginBottom: 18 }}>CONTRACTOR STAFF</div>
        <div style={{ display: "flex" }}>
          <Card tone="amber" word="Pending" text="Registered. Waiting for the Supervisor, then the Manager." delay={80} width={420} />
          <Arrow delay={105} />
          <Card tone="green" word="Active" text="Both approved. The leader can later set a worker Inactive." delay={115} width={420} />
        </div>
      </div>
    </div>
  </Frame>
);

const LETTERS: [string, string][] = [
  ["SP", "Safety Passport sample"],
  ["G", "Good"],
  ["P", "Poor"],
  ["N", "Non-Conformance"],
  ["C", "Client Complaint"],
];

const Letter: React.FC<{ letter: string; word: string; delay: number }> = ({ letter, word, delay }) => {
  const s = useIn(delay);
  return (
    <div style={{ width: 316, borderRadius: 28, padding: "28px 26px", background: "rgba(255,255,255,0.05)", border: "2px solid rgba(255,255,255,0.1)", opacity: s, translate: `0px ${(1 - s) * 40}px` }}>
      <div style={{ color: COLORS.yellow, fontSize: 84, fontWeight: 800, lineHeight: 1 }}>{letter}</div>
      <div style={{ marginTop: 14, color: COLORS.text, fontSize: 30, fontWeight: 600 }}>{word}</div>
    </div>
  );
};

const Score: React.FC = () => {
  const ranks = useIn(150);
  const pen = useIn(190);
  return (
    <Frame>
      <Head n={3} title="SPGPNC score" sub="The daily and monthly performance score, made from five counts." />
      <div style={{ position: "absolute", left: 120, top: 460, display: "flex", gap: 22 }}>
        {LETTERS.map(([l, w], i) => <Letter key={l} letter={l} word={w} delay={20 + i * 14} />)}
      </div>
      <div style={{ position: "absolute", left: 120, top: 740, display: "flex", alignItems: "center", gap: 26, opacity: ranks, translate: `0px ${(1 - ranks) * 30}px` }}>
        <span style={{ color: COLORS.text, fontSize: 40, fontWeight: 700 }}>The score gives a rank:</span>
        <Pill tone="gold" size={38}>Gold</Pill>
        <Pill tone="silver" size={38}>Silver</Pill>
        <Pill tone="bronze" size={38}>Bronze</Pill>
      </div>
      <div style={{ position: "absolute", left: 120, top: 850, color: COLORS.muted, fontSize: 34, fontWeight: 500, opacity: pen }}>
        Penalties follow the settings your Company Admin chose.
      </div>
    </Frame>
  );
};

const cross = () => <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: FADE })} />;

export const StatusWords: React.FC = () => (
  <TransitionSeries>
    <TransitionSeries.Sequence name="Intro" durationInFrames={INTRO}>
      <Intro role="General" title="Status words explained" summary="What each word on your screen means" actions={0} />
    </TransitionSeries.Sequence>
    {cross()}
    <TransitionSeries.Sequence name="Records" durationInFrames={SCENE}>
      <Records />
    </TransitionSeries.Sequence>
    {cross()}
    <TransitionSeries.Sequence name="Contractors" durationInFrames={SCENE}>
      <Contractors />
    </TransitionSeries.Sequence>
    {cross()}
    <TransitionSeries.Sequence name="Score" durationInFrames={SCENE}>
      <Score />
    </TransitionSeries.Sequence>
    {cross()}
    <TransitionSeries.Sequence name="Tips" durationInFrames={OUTRO}>
      <Outro
        tips={[
          ["Returned?", "Read the comment, fix it, submit again."],
          ["Approved", "Only approved records have a PDF."],
          ["Your rank", "See it on your dashboard."],
        ]}
      />
    </TransitionSeries.Sequence>
  </TransitionSeries>
);

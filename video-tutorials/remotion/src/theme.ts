import { loadFont } from "@remotion/google-fonts/Figtree";

export const { fontFamily } = loadFont("normal", { weights: ["500", "700", "800"], subsets: ["latin"] });

export const COLORS = {
  yellow: "#F7D31A",
  yellowDeep: "#EAB308",
  ink: "#12171E",
  inkDeep: "#0B0F14",
  inkSoft: "#222A36",
  text: "#FFFFFF",
  muted: "#AAB4C2",
};

export type Box = { x: number; y: number; w: number; h: number };
export type Step = { image: string; caption: string; sub?: string; box: Box | null; circle?: boolean; final?: boolean; noTap?: boolean };

/** Phone viewport the screenshots were taken at (CSS px). */
export const VIEWPORT = { width: 390, height: 844 };
/** Desktop browser size of web tutorials (capture/lib.mjs WEB_VIEW). */
export const WEB_VIEWPORT = { width: 1440, height: 900 };

export const FPS = 30;
export const INTRO = 75;
export const STEP = 84;
export const FINAL = 105;
export const OUTRO = 120;
export const FADE = 10;

/** Numbered actions; the result screen at the end is not one. */
export const actionsOf = (steps: Step[]) => steps.filter((s) => !s.final).length;

export const durationOf = (steps: Step[]) =>
  INTRO + steps.reduce((t, s) => t + (s.final ? FINAL : STEP), 0) + OUTRO - (steps.length + 1) * FADE;

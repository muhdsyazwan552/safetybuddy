import React from "react";
import { Composition, Folder } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { Intro, Outro, StepScene } from "./Scenes";
import { FADE, FINAL, FPS, INTRO, OUTRO, STEP, actionsOf, durationOf } from "./theme";
import { TUTORIALS, Tutorial } from "./tutorials";
import { STATUS_WORDS_DURATION, StatusWords } from "./StatusWords";

const cross = () => <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: FADE })} />;

/** One tutorial: intro, one scene per step, tips. */
export const TutorialVideo: React.FC<{ id: string }> = ({ id }) => {
  const t = TUTORIALS.find((x) => x.id === id) as Tutorial;
  const actions = actionsOf(t.steps);

  return (
    <TransitionSeries>
      <TransitionSeries.Sequence name="Intro" durationInFrames={INTRO}>
        <Intro role={t.role} title={t.title} summary={t.summary} actions={actions} />
      </TransitionSeries.Sequence>
      {t.steps.map((step, i) => (
        <React.Fragment key={step.image}>
          {cross()}
          <TransitionSeries.Sequence name={step.caption} durationInFrames={step.final ? FINAL : STEP}>
            <StepScene step={step} index={i} slug={t.slug} role={t.role} actions={actions} web={t.web} />
          </TransitionSeries.Sequence>
        </React.Fragment>
      ))}
      {cross()}
      <TransitionSeries.Sequence name="Tips" durationInFrames={OUTRO}>
        <Outro tips={t.tips} />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};

const roles = [...new Set(TUTORIALS.map((t) => t.role))];

export const MyComposition = () => (
  <>
    {roles.map((role) => (
      <Folder key={role} name={role.replace(/[^a-zA-Z0-9-]+/g, "-")}>
        {TUTORIALS.filter((t) => t.role === role).map((t) => (
          <Composition
            key={t.id}
            id={t.id}
            component={TutorialVideo}
            defaultProps={{ id: t.id }}
            durationInFrames={durationOf(t.steps)}
            fps={FPS}
            width={t.web ? 1920 : 1080}
            height={t.web ? 1080 : 1920}
          />
        ))}
        {role === "General" && (
          // drawn, not recorded: no steps
          <Composition id="general-status-words" component={StatusWords} durationInFrames={STATUS_WORDS_DURATION} fps={FPS} width={1920} height={1080} />
        )}
      </Folder>
    ))}
  </>
);

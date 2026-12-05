import type { TutorialStepId } from "../game-core";

/** G-07: what each first-time hint says. */
const TEXT: Record<TutorialStepId, string> = {
  touch: "Touch your pet to gather Biomass. Biomass is its food.",
  feed: "You have enough Biomass. Feed your pet: it fills it up and helps it grow.",
  basket: "Your pet gathers food into its basket. Collect it to get Biomass.",
  minigames: "Minigames earn much more food. Open Minigames to play one.",
};

interface Props {
  step: TutorialStepId;
  onDismiss: () => void;
  onSkipAll: () => void;
}

/** A small card with the current first-time hint, a "Got it" button and a way to turn hints off. */
export function CoachHint({ step, onDismiss, onSkipAll }: Props) {
  return (
    <section className="mv-coach" role="status" aria-live="polite" aria-label="Tip">
      <p className="mv-coach-text">{TEXT[step]}</p>
      <div className="mv-coach-actions">
        <button type="button" className="mv-coach-btn" onClick={onDismiss}>
          Got it
        </button>
        <button type="button" className="mv-coach-skip" onClick={onSkipAll}>
          Skip tips
        </button>
      </div>
    </section>
  );
}

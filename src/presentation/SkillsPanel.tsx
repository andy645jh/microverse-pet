import type { SkillId } from "../config/gameConfig";
import type { SkillEffect, SkillView } from "../simulation";

interface Props {
  skills: readonly SkillView[];
  research: number;
  onLearn: (skill: SkillId) => void;
}

const SKILL_TEXT: Record<SkillId, { name: string; blurb: string }> = {
  foraging: { name: "Foraging", blurb: "Your pet gathers food into the basket faster, and the basket holds more." },
  wits: { name: "Wits", blurb: "Your pet plays Bubble Four better. Beating a wiser pet pays more Research." },
};

const fmtRate = (perSecond: number) => `${Math.round(perSecond * 3600)} food an hour`;

function effectText(effect: SkillEffect): string {
  return effect.kind === "foraging"
    ? `${fmtRate(effect.ratePerSecond)}, basket ${effect.capacity}`
    : `a win pays ${effect.winResearch} Research`;
}

/** The Skills screen: teach the pet skills with Research. All costs and rules come from the game core. */
export function SkillsPanel({ skills, research, onLearn }: Props) {
  return (
    <section className="mv-card" aria-label="Skills">
      <div className="d-flex align-items-baseline justify-content-between mb-3">
        <h2 className="h5 mb-0">Skills</h2>
        <span className="small fw-semibold">Research {Math.floor(research)}</span>
      </div>
      <div className="d-flex flex-column gap-3">
        {skills.map((s) => {
          const text = SKILL_TEXT[s.id];
          const reason =
            s.nextCost === null
              ? "Fully learned."
              : s.shortfall > 0
                ? `Need ${s.shortfall} more Research. Bubble Four earns it.`
                : !s.canLearn
                  ? "Finish your Bubble Four game first."
                  : null;
          return (
            <div key={s.id} className="mv-skill">
              <div className="d-flex align-items-center justify-content-between gap-3">
                <div>
                  <div className="fw-semibold">
                    {text.name}{" "}
                    <span className="mv-pips" aria-label={`Level ${s.level} of ${s.maxLevel}`}>
                      {Array.from({ length: s.maxLevel }, (_, i) => (
                        <span key={i} className={i < s.level ? "mv-pip mv-pip-on" : "mv-pip"} aria-hidden="true" />
                      ))}
                    </span>
                  </div>
                  <div className="small">{text.blurb}</div>
                  <div className="small">
                    Now: {effectText(s.now)}.
                    {s.next && ` Next level: ${effectText(s.next)}, and +${s.xpPerLevel} XP.`}
                  </div>
                  {reason && <div className="small fst-italic">{reason}</div>}
                </div>
                {s.nextCost !== null && (
                  <button
                    type="button"
                    className="mv-buy text-nowrap"
                    disabled={!s.canLearn}
                    onClick={() => onLearn(s.id)}
                    aria-label={`Teach ${text.name} level ${s.level + 1} for ${s.nextCost} Research`}
                  >
                    Teach: {s.nextCost} Research
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export const skillName = (skill: SkillId): string => SKILL_TEXT[skill].name;

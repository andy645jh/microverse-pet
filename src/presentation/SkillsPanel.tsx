import { POD } from "./terms";
import type { SkillId } from "../config/gameConfig";
import type { SkillEffect, SkillView } from "../simulation";
import { Icon } from "./icons/Icon";
import type { IconName } from "./icons/tablerIcons";
import { ScreenHeader, StatusChip } from "./ScreenHeader";

interface Props {
  skills: readonly SkillView[];
  research: number;
  onLearn: (skill: SkillId) => void;
}

const SKILL_TEXT: Record<SkillId, { name: string; blurb: string }> = {
  foraging: { name: "Foraging", blurb: `Your pet gathers food into the ${POD} faster, and the ${POD} holds more.` },
  wits: { name: "Wits", blurb: "Your pet plays Bubble Four better. Beating a wiser pet pays more Research." },
};

const fmtRate = (perSecond: number) => `${Math.round(perSecond * 3600)} food an hour`;

function effectText(effect: SkillEffect): string {
  return effect.kind === "foraging"
    ? `${fmtRate(effect.ratePerSecond)}, ${POD} holds ${effect.capacity}`
    : `a win pays ${effect.winResearch} Research`;
}

const SKILL_ICON: Record<SkillId, IconName> = { foraging: "basket", wits: "skills" };

/** The Skills screen: teach the pet skills with Research. All costs and rules come from the game core. */
export function SkillsPanel({ skills, research, onLearn }: Props) {
  return (
    <section className="mv-screen-body" aria-labelledby="mv-skills-title">
      <ScreenHeader
        id="mv-skills-title"
        icon="skills"
        title="Skills"
        aside={
          <StatusChip icon="research" color="var(--mv-research)">
            <span className="visually-hidden">Research </span>
            {Math.floor(research)}
          </StatusChip>
        }
      />
      <div className="mv-items">
        {skills.map((s) => {
          const text = SKILL_TEXT[s.id];
          const reason =
            s.nextCost === null
              ? "Fully learned."
              : s.shortfall > 0
                ? `Need ${s.shortfall} more Research. Bubble Four earns it.`
                : !s.canLearn
                  ? "Finish your Bubble Four game first."
                  : `+${s.xpPerLevel} XP for your pet.`;
          return (
            <article key={s.id} className="mv-item" aria-labelledby={`mv-skill-${s.id}`}>
              <div className="mv-item-head">
                <span className="mv-item-icon" aria-hidden="true">
                  <Icon name={SKILL_ICON[s.id]} size={22} />
                </span>
                <h3 className="mv-item-title" id={`mv-skill-${s.id}`}>
                  {text.name}
                </h3>
                <span className="mv-pips" role="img" aria-label={`Level ${s.level} of ${s.maxLevel}`}>
                  {Array.from({ length: s.maxLevel }, (_, i) => (
                    <span key={i} className={i < s.level ? "mv-pip mv-pip-on" : "mv-pip"} aria-hidden="true" />
                  ))}
                </span>
              </div>
              <p className="mv-item-text">{text.blurb}</p>
              <p className="mv-item-text">
                Now: {effectText(s.now)}.{s.next && ` Next level: ${effectText(s.next)}.`}
              </p>
              <div className="mv-item-foot">
                <span className="mv-item-note">{reason}</span>
                {s.nextCost !== null && (
                  <button
                    type="button"
                    className="mv-buy"
                    disabled={!s.canLearn}
                    onClick={() => onLearn(s.id)}
                    aria-label={`Teach ${text.name} level ${s.level + 1} for ${s.nextCost} Research`}
                  >
                    Teach
                    <span className="mv-buy-cost" aria-hidden="true">
                      <Icon name="research" size={12} />
                      {s.nextCost}
                    </span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export const skillName = (skill: SkillId): string => SKILL_TEXT[skill].name;

import type { PetProfileView } from "../progression";
import { Icon } from "./icons/Icon";
import type { IconName } from "./icons/tablerIcons";
import { ScreenHeader } from "./ScreenHeader";
import { skillName } from "./SkillsPanel";
import { stageImage } from "./stageImage";
import { FOOD, PHASE_NAME, POD } from "./terms";

const fmt = (n: number) => Math.floor(n).toLocaleString();

interface Row {
  icon: IconName;
  label: string;
  value: string;
  tone?: "low" | "happy";
}

interface Props {
  view: PetProfileView;
  /** F-07 / F-08: Settings (backups, start over) opens from here. */
  onOpenSettings: () => void;
}

/**
 * G-05 / G-12 slice 5: the Pet screen. The pet large, its name, stage and XP, then one row per value
 * the game keeps: needs, health, skill levels, total XP and the basket. Nothing that isn't in state.
 */
export function PetPanel({ view, onOpenSettings }: Props) {
  const { pet, fullness, mood, sick } = view;
  const xpText = pet.isMaxStage ? "Fully evolved" : `${fmt(pet.xpIntoStage)} / ${fmt(pet.xpForNextStage ?? 0)} XP to the next stage`;
  const rows: Row[] = [
    { icon: "fullness", label: "Fullness", value: `${fullness.percent}%${fullness.low ? ", hungry" : ""}`, tone: fullness.low ? "low" : undefined },
    {
      icon: mood.level === "sad" ? "moodSad" : "mood",
      label: "Mood",
      value: `${mood.percent}%${mood.level === "content" ? "" : `, ${mood.level}`}`,
      tone: mood.level === "sad" ? "low" : mood.level === "happy" ? "happy" : undefined,
    },
    { icon: sick ? "sick" : "medicine", label: "Health", value: sick ? "Unwell" : "Well", tone: sick ? "low" : undefined },
    ...view.skills.map((s): Row => ({ icon: s.id === "foraging" ? "basket" : "skills", label: skillName(s.id), value: `Level ${s.level} of ${s.maxLevel}` })),
    { icon: "food", label: POD, value: `${Math.round(view.basketPerHour)} ${FOOD.toLowerCase()} an hour, holds ${fmt(view.basketCapacity)}` },
    { icon: "star", label: "Total XP", value: fmt(pet.xp) },
  ];
  return (
    <section className="mv-screen-body" aria-labelledby="mv-pet-title">
      <ScreenHeader
        id="mv-pet-title"
        icon="pet"
        title="Pet"
        aside={
          <span className="mv-status">
            Stage {pet.stage} of {view.stageCount}
          </span>
        }
      />
      <div className="mv-card mv-pet">
        <div className="mv-pet-hero">
          <img className="mv-pet-img" src={stageImage(pet.stage)} alt="" draggable={false} />
          <h3 className="mv-pet-name">{pet.name}</h3>
          <p className="mv-pet-stage">{PHASE_NAME[pet.phase]}</p>
          <div
            className="mv-pet-bar"
            role="progressbar"
            aria-label="Evolution progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(pet.progress * 100)}
            aria-valuetext={xpText}
          >
            <span className="mv-pet-fill" style={{ width: `${pet.progress * 100}%` }} />
          </div>
          <p className="mv-pet-xp" aria-hidden="true">
            {xpText}
          </p>
        </div>
        <dl className="mv-pet-rows">
          {rows.map((r) => (
            <div className={`mv-pet-row${r.tone ? ` mv-pet-${r.tone}` : ""}`} key={r.label}>
              <dt>
                <span className="mv-pet-icon" aria-hidden="true">
                  <Icon name={r.icon} size={18} />
                </span>
                {r.label}
              </dt>
              <dd>{r.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <button type="button" className="mv-buy mv-buy-quiet mv-pet-settings" onClick={onOpenSettings}>
        <Icon name="settings" size={18} />
        Settings: backups and start over
      </button>
    </section>
  );
}

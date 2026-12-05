import { forwardRef } from "react";
import type { Resources } from "../game-core";
import type { PetView } from "../progression";
import { Icon } from "./icons/Icon";
import type { IconName } from "./icons/tablerIcons";
import { RESOURCE_NAME } from "./terms";

const fmt = (n: number) => Math.floor(n).toLocaleString();

const RESOURCES: readonly { id: keyof Resources; icon: IconName; color: string }[] = [
  { id: "biomass", icon: "food", color: "var(--mv-biomass)" },
  { id: "energy", icon: "energy", color: "var(--mv-energy)" },
  { id: "research", icon: "research", color: "var(--mv-research)" },
];

interface Props {
  pet: PetView;
  stageCount: number;
  resources: Resources;
}

/**
 * G-12 slice 1: the top bar, always one row. Left, the level badge: the stage number, the pet's name
 * and the XP bar in one pill. Right, one chip per resource: an icon and the amount (the name is there
 * for screen readers and as a tooltip).
 */
export const TopBar = forwardRef<HTMLElement, Props>(function TopBar({ pet, stageCount, resources }, ref) {
  const xpText = pet.isMaxStage ? "Max" : `${fmt(pet.xpIntoStage)}/${fmt(pet.xpForNextStage ?? 0)}`;
  return (
    <header ref={ref} className="mv-overlay mv-top mv-topbar">
      <div className="mv-level" title={`Stage ${pet.stage} of ${stageCount}: ${pet.name}`}>
        <span className="mv-level-num" aria-hidden="true">
          {pet.stage}
        </span>
        <span className="mv-level-body">
          <span className="mv-level-name">
            <span className="visually-hidden">
              Stage {pet.stage} of {stageCount}:{" "}
            </span>
            {pet.name}
          </span>
          <span className="mv-level-xp">
            <span
              className="mv-level-bar"
              role="progressbar"
              aria-label="Evolution progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(pet.progress * 100)}
              aria-valuetext={pet.isMaxStage ? "Fully evolved" : `${xpText} XP`}
            >
              <span className="mv-level-fill" style={{ width: `${pet.progress * 100}%` }} />
            </span>
            <span className="mv-level-text" aria-hidden="true">
              {xpText}
            </span>
          </span>
        </span>
      </div>
      <div className="mv-chips" role="group" aria-label="Resources">
        {RESOURCES.map((r) => (
          <span className="mv-chip" key={r.id} title={RESOURCE_NAME[r.id]}>
            <span className="mv-chip-icon" style={{ background: r.color }}>
              <Icon name={r.icon} size={14} />
            </span>
            <span className="visually-hidden">{RESOURCE_NAME[r.id]} </span>
            {fmt(resources[r.id])}
          </span>
        ))}
      </div>
    </header>
  );
});

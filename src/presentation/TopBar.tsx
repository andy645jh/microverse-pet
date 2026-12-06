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
  /** Tapping the level badge opens the Pet screen (G-12 slice 5). */
  onOpenPet: () => void;
  /** The gear at the right end opens Settings (backups, start over). */
  onOpenSettings: () => void;
  /** Settings is the open screen: the gear is lit, as the current tab is. */
  settingsOpen: boolean;
}

/**
 * G-12 slice 1: the top bar, always one row. Left, the level badge: the stage number, the pet's name
 * and the XP bar in one pill; it is a button that opens the Pet screen. Right, one chip per resource:
 * an icon and the amount (the name is there for screen readers and as a tooltip). Last, a gear for Settings.
 */
export const TopBar = forwardRef<HTMLElement, Props>(function TopBar({ pet, stageCount, resources, onOpenPet, onOpenSettings, settingsOpen }, ref) {
  const xpText = pet.isMaxStage ? "Max" : `${fmt(pet.xpIntoStage)}/${fmt(pet.xpForNextStage ?? 0)}`;
  const label = `Stage ${pet.stage} of ${stageCount}: ${pet.name}, ${pet.isMaxStage ? "fully evolved" : `${xpText} XP`}. Open the Pet screen`;
  return (
    <header ref={ref} className="mv-overlay mv-top mv-topbar">
      <button type="button" className="mv-level" aria-label={label} title={`Stage ${pet.stage} of ${stageCount}: ${pet.name}`} onClick={onOpenPet}>
        <span className="mv-level-num" aria-hidden="true">
          {pet.stage}
        </span>
        <span className="mv-level-body" aria-hidden="true">
          <span className="mv-level-name">{pet.name}</span>
          <span className="mv-level-xp">
            <span className="mv-level-bar">
              <span className="mv-level-fill" style={{ width: `${pet.progress * 100}%` }} />
            </span>
            <span className="mv-level-text">{xpText}</span>
          </span>
        </span>
      </button>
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
      <button
        type="button"
        className="mv-gear"
        aria-label="Settings"
        aria-current={settingsOpen ? "page" : undefined}
        title="Settings"
        onClick={onOpenSettings}
      >
        <Icon name="settings" size={20} />
      </button>
    </header>
  );
});

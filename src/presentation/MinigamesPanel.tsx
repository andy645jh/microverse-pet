import type { MinigameId } from "../config/gameConfig";
import type { MinigameMenuView } from "../simulation";
import { Icon } from "./icons/Icon";
import type { IconName } from "./icons/tablerIcons";
import { ScreenHeader, StatusChip } from "./ScreenHeader";
import { FOOD } from "./terms";

interface Props {
  menus: Record<MinigameId, MinigameMenuView>;
  onPlay: (game: MinigameId) => void;
}

const GAMES: readonly { id: MinigameId; name: string; icon: IconName; blurb: string }[] = [
  { id: "catch", name: "Catch", icon: "basket", blurb: `Slide under the falling food. Three misses end the round. Earns ${FOOD}.` },
  {
    id: "juggle",
    name: "Juggle",
    icon: "food",
    blurb: `Bop food bubbles back into the air before they fall, and shoo the thief jellyfish. Three drops end the round. Earns ${FOOD}.`,
  },
  {
    id: "dive",
    name: "Treasure Dive",
    icon: "crystal",
    blurb: `Dive for crystals and bring them up to bank them: more at once pays a bonus. Mind your air and the tentacles. Earns ${FOOD}.`,
  },
  {
    id: "bubbleFour",
    name: "Bubble Four",
    icon: "research",
    blurb: "Four in a row against your pet. Earns Research: a win pays most, a draw or a loss a little.",
  },
];

/** The Games screen: the list of minigames, each with its Energy cost and a Play button. */
export function MinigamesPanel({ menus, onPlay }: Props) {
  const anyStartable = GAMES.some((g) => menus[g.id].canStart);
  const someoneActive = GAMES.some((g) => menus[g.id].hasActiveSession);
  const energy = Math.floor(menus.catch.energy);
  return (
    <section className="mv-screen-body" aria-labelledby="mv-games-title">
      <ScreenHeader
        id="mv-games-title"
        icon="games"
        title="Games"
        aside={
          <StatusChip icon="energy" color="var(--mv-energy)">
            <span className="visually-hidden">Energy </span>
            {energy}
          </StatusChip>
        }
      />
      <div className="mv-items">
        {GAMES.map((g) => {
          const menu = menus[g.id];
          const short = Math.max(0, Math.ceil(menu.energyCost - menu.energy));
          return (
            <article key={g.id} className="mv-item" aria-labelledby={`mv-game-${g.id}`}>
              <div className="mv-item-head">
                <span className="mv-item-icon" aria-hidden="true">
                  <Icon name={g.icon} size={22} />
                </span>
                <h3 className="mv-item-title" id={`mv-game-${g.id}`}>
                  {g.name}
                </h3>
              </div>
              <p className="mv-item-text">{g.blurb}</p>
              <div className="mv-item-foot">
                <span className="mv-item-note">
                  {menu.canStart ? `Costs ${menu.energyCost} Energy.` : short > 0 ? `Need ${short} more Energy.` : "Finish your current game first."}
                </span>
                <button type="button" className="mv-buy" disabled={!menu.canStart} onClick={() => onPlay(g.id)} aria-label={`Play ${g.name} for ${menu.energyCost} Energy`}>
                  Play
                  <span className="mv-buy-cost" aria-hidden="true">
                    <Icon name="energy" size={12} />
                    {menu.energyCost}
                  </span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {!anyStartable && !someoneActive && <p className="mv-screen-note">Not enough Energy yet. It refills over time.</p>}
      <p className="mv-screen-note">More minigames are coming.</p>
    </section>
  );
}

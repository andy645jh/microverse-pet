import type { MinigameId } from "../config/gameConfig";
import type { MinigameMenuView } from "../simulation";
import { FOOD } from "./terms";

interface Props {
  menus: Record<MinigameId, MinigameMenuView>;
  onPlay: (game: MinigameId) => void;
}

const GAMES: readonly { id: MinigameId; name: string; blurb: string }[] = [
  { id: "catch", name: "Catch", blurb: `Slide under the falling food. Three misses end the round. Earns ${FOOD}.` },
  {
    id: "juggle",
    name: "Juggle",
    blurb: `Bop food bubbles back into the air before they fall, and shoo the thief jellyfish. Three drops end the round. Earns ${FOOD}.`,
  },
  {
    id: "bubbleFour",
    name: "Bubble Four",
    blurb: "Four in a row against your pet. Earns Research: a win pays most, a draw or a loss a little.",
  },
];

/** The list of minigames. */
export function MinigamesPanel({ menus, onPlay }: Props) {
  const anyStartable = GAMES.some((g) => menus[g.id].canStart);
  const someoneActive = GAMES.some((g) => menus[g.id].hasActiveSession);
  return (
    <section className="mv-card" aria-label="Minigames">
      <h2 className="h5 mb-3">Minigames</h2>
      <div className="d-flex flex-column gap-3">
        {GAMES.map((g) => {
          const menu = menus[g.id];
          return (
            <div key={g.id} className="d-flex align-items-center justify-content-between gap-3">
              <div>
                <div className="fw-semibold">{g.name}</div>
                <div className="small">{g.blurb}</div>
                <div className="small">
                  Costs {menu.energyCost} Energy (you have {Math.floor(menu.energy)}).
                </div>
              </div>
              <button type="button" className="mv-buy" disabled={!menu.canStart} onClick={() => onPlay(g.id)} aria-label={`Play ${g.name}`}>
                Play
              </button>
            </div>
          );
        })}
      </div>
      {!anyStartable && !someoneActive && <p className="small mt-3 mb-0">Not enough Energy yet. It refills over time.</p>}
      <p className="small mt-3 mb-0">More minigames are coming.</p>
    </section>
  );
}

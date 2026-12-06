import type { AwaySummary } from "../persistence";
import { Icon } from "./icons/Icon";
import type { IconName } from "./icons/tablerIcons";
import { stageIcon } from "./stageImage";
import { FOOD, POD } from "./terms";

const fmt = (n: number) => Math.floor(n).toLocaleString();

/** "5 min", "2 h 5 min" or "3 d 4 h". */
export function formatAway(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${Math.max(1, minutes)} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ${minutes % 60} min`;
  return `${Math.floor(hours / 24)} d ${hours % 24} h`;
}

interface Props {
  summary: AwaySummary;
  stage: number;
  species: string;
  onClose: () => void;
}

/**
 * The welcome-back card (E-23), restyled in G-12 slice 7: the pet, how long the player was away, then
 * one row with an icon for each thing that happened meanwhile.
 */
export function WelcomeCard({ summary, stage, species, onClose }: Props) {
  const rows: { icon: IconName; text: string; warn?: boolean }[] = [];
  if (Math.floor(summary.basketGained) >= 1) rows.push({ icon: "basket", text: `Your ${POD} gathered ${fmt(summary.basketGained)} ${FOOD.toLowerCase()}.` });
  if (Math.floor(summary.energyGained) >= 1) rows.push({ icon: "energy", text: `You regained ${fmt(summary.energyGained)} Energy.` });
  if (Math.floor(summary.satietyLost) >= 1) rows.push({ icon: "fullness", text: "Your pet got a little hungry.", warn: true });
  if (summary.becameSick) rows.push({ icon: "sick", text: "Your pet isn't feeling well. Medicine will help.", warn: true });
  return (
    <div className="mv-welcome">
      <section className="mv-card mv-welcome-card" role="dialog" aria-labelledby="mv-welcome-title" aria-describedby="mv-welcome-body">
        <img className="mv-welcome-pet" src={stageIcon(species, stage)} alt="" draggable={false} />
        <h2 className="mv-welcome-title" id="mv-welcome-title">
          Welcome back!
        </h2>
        <div id="mv-welcome-body">
          <p className="mv-welcome-away">You were away for {formatAway(summary.awaySeconds)}.</p>
          {rows.length > 0 && (
            <ul className="mv-welcome-rows">
              {rows.map((r) => (
                <li key={r.icon} className={r.warn ? "mv-welcome-warn" : undefined}>
                  <span className="mv-welcome-icon" aria-hidden="true">
                    <Icon name={r.icon} size={18} />
                  </span>
                  {r.text}
                </li>
              ))}
            </ul>
          )}
        </div>
        {/* Focus starts on the card, so keyboard and screen-reader users meet it first (G-08). */}
        <button type="button" className="mv-buy" onClick={onClose} autoFocus>
          Nice!
        </button>
      </section>
    </div>
  );
}

import type { ItemDef, ItemId } from "../config/gameConfig";
import type { ShopItemView } from "../progression";
import { Icon } from "./icons/Icon";
import type { IconName } from "./icons/tablerIcons";
import { ScreenHeader, StatusChip } from "./ScreenHeader";
import { FOOD } from "./terms";

interface Props {
  items: readonly ShopItemView[];
  food: number;
  sick: boolean;
  onBuy: (item: ItemId) => void;
  onUse: (item: ItemId) => void;
}

const ITEM_TEXT: Record<ItemId, { name: string; blurb: string; icon: IconName }> = {
  berryTreat: { name: "Berry Treat", blurb: "A sweet berry that cheers your pet up.", icon: "mood" },
  growthSnack: { name: "Growth Snack", blurb: "A hearty snack that fills your pet and helps it grow.", icon: "evolution" },
  energyJelly: { name: "Energy Jelly", blurb: "A fizzy jelly that gives Energy for one more game. One a day.", icon: "energy" },
  medicine: { name: "Medicine", blurb: "Keep one for when your pet is unwell. The Medicine button uses it first.", icon: "medicine" },
  glowPearl: { name: "Glow Pearl", blurb: "A rare pearl from the deep. Not sold: Treasure Dive may find one.", icon: "star" },
};

export const itemName = (id: ItemId): string => ITEM_TEXT[id].name;
/** "a Berry Treat", "an Energy Jelly". */
export const aItem = (id: ItemId): string => `${/^[AEIOU]/.test(ITEM_TEXT[id].name) ? "an" : "a"} ${ITEM_TEXT[id].name}`;

/** What one item does, from the config ("+30 Mood, +50 XP"). */
function effectText(def: ItemDef): string {
  const e = def.effect;
  const parts = [
    e.mood ? `+${e.mood} Mood` : "",
    e.satiety ? `+${e.satiety} Fullness` : "",
    e.xp ? `+${e.xp} XP` : "",
    e.energy ? `+${e.energy} Energy` : "",
    e.cures ? "Cures sickness" : "",
  ];
  return parts.filter(Boolean).join(", ");
}

/** The note under an item: why it cannot be used or bought, or a helpful word. */
function noteFor(item: ShopItemView, sick: boolean): string {
  if (item.owned > 0 && item.useBlock) {
    if (item.useBlock === "mood_full") return "Mood is already full.";
    if (item.useBlock === "energy_full") return "Energy is already full.";
    if (item.useBlock === "not_sick") return "Your pet is well: keep it for later.";
  }
  if (item.def.price !== null && item.buyBlock) {
    if (item.buyBlock === "daily_limit") return "Bought today. More tomorrow.";
    if (item.buyBlock === "bag_full") return "Your bag cannot hold more of these.";
    if (item.buyBlock === "short" && item.owned === 0) return `Need ${item.shortfall} more ${FOOD}.`;
  }
  if (sick && item.def.effect.xp) return "Your pet is unwell, so it grows half as much.";
  return "";
}

/** C-08: the Shop screen. Every item, with how many are in the bag; Use gives one to the pet, Buy spends Food. */
export function ShopPanel({ items, food, sick, onBuy, onUse }: Props) {
  return (
    <section className="mv-screen-body" aria-labelledby="mv-shop-title">
      <ScreenHeader
        id="mv-shop-title"
        icon="shop"
        title="Shop"
        aside={
          <StatusChip icon="food" color="var(--mv-biomass)">
            <span className="visually-hidden">{FOOD} </span>
            {Math.floor(food)}
          </StatusChip>
        }
      />
      <div className="mv-items">
        {items.map((item) => {
          const { def } = item;
          const text = ITEM_TEXT[def.id];
          const note = noteFor(item, sick);
          return (
            <article key={def.id} className={`mv-item${def.price === null ? " mv-item-rare" : ""}`} aria-labelledby={`mv-shop-${def.id}`}>
              <div className="mv-item-head">
                <span className="mv-item-icon" aria-hidden="true">
                  <Icon name={text.icon} size={22} />
                </span>
                <h3 className="mv-item-title" id={`mv-shop-${def.id}`}>
                  {text.name}
                </h3>
                {item.owned > 0 && <span className="mv-bag-count">In bag: {item.owned}</span>}
              </div>
              <p className="mv-item-text">{text.blurb}</p>
              <p className="mv-item-text mv-item-effect">{effectText(def)}</p>
              <div className="mv-item-foot">
                <span className="mv-item-note">{note}</span>
                <span className="mv-item-actions">
                  {item.owned > 0 && (
                    <button type="button" className="mv-buy mv-use" disabled={item.useBlock !== null} onClick={() => onUse(def.id)} aria-label={`Give your pet ${aItem(def.id)}`}>
                      Use
                    </button>
                  )}
                  {def.price !== null && (
                    <button
                      type="button"
                      className="mv-buy"
                      disabled={item.buyBlock !== null}
                      onClick={() => onBuy(def.id)}
                      aria-label={`Buy ${aItem(def.id)} for ${def.price} ${FOOD}`}
                    >
                      Buy
                      <span className="mv-buy-cost" aria-hidden="true">
                        <Icon name="food" size={12} />
                        {def.price}
                      </span>
                    </button>
                  )}
                </span>
              </div>
            </article>
          );
        })}
      </div>
      <p className="mv-screen-note">Items wait in your bag until you give them to your pet.</p>
    </section>
  );
}

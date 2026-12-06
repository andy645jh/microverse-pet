import type { HealthView } from "../simulation";
import type { BasketView } from "../simulation";
import type { PetView } from "../progression";
import { Icon } from "./icons/Icon";
import type { IconName } from "./icons/tablerIcons";
import { FOOD, POD } from "./terms";

const fmt = (n: number) => Math.floor(n).toLocaleString();

interface CareButtonProps {
  icon: IconName;
  label: string;
  /** The small line under the label: what it gives, or why it can't be used yet. */
  detail: string;
  /** Food cost shown as a badge in the corner, if the action costs something. */
  cost?: number;
  /** 0..1 fill drawn behind the icon (the basket). */
  fill?: number;
  disabled: boolean;
  highlight: boolean;
  /** Read out instead of label + detail, when that would be unclear. */
  ariaLabel: string;
  tone?: "full" | "alert";
  onClick: () => void;
}

/** A big square care button: icon, label, a detail line, and an optional cost badge. */
function CareButton({ icon, label, detail, cost, fill, disabled, highlight, ariaLabel, tone, onClick }: CareButtonProps) {
  const classes = ["mv-care-btn", tone ? `mv-care-${tone}` : "", highlight ? "mv-coach-target" : ""].filter(Boolean).join(" ");
  return (
    <button type="button" className={classes} disabled={disabled} aria-label={ariaLabel} title={ariaLabel} onClick={onClick}>
      <span className="mv-care-icon" aria-hidden="true">
        {fill !== undefined && <span className="mv-care-fill" style={{ height: `${Math.round(fill * 100)}%` }} />}
        <Icon name={icon} size={26} />
      </span>
      <span className="mv-care-label" aria-hidden="true">
        {label}
      </span>
      <span className="mv-care-detail" aria-hidden="true">
        {detail}
      </span>
      {cost !== undefined && (
        <span className="mv-care-cost" aria-hidden="true">
          <Icon name="food" size={11} />
          {cost}
        </span>
      )}
    </button>
  );
}

interface Props {
  pet: PetView;
  basket: BasketView;
  health: HealthView;
  /** G-07: which control the current first-time tip points at, if any. */
  hint: string | null;
  onCollect: () => void;
  onFeed: () => void;
  onMedicine: () => void;
}

/**
 * G-12 slice 3: the care bar on Home. Basket (fills up, tap to collect), Feed (cost badge, the XP it
 * gives), and Medicine only while the pet is sick. A disabled button says why on its detail line.
 */
export function CareBar({ pet, basket, health, hint, onCollect, onFeed, onMedicine }: Props) {
  const basketText = `${fmt(basket.whole)}/${fmt(basket.capacity)}`;
  const feedDetail = pet.canFeed ? `+${pet.feedXp} XP` : `Need ${pet.feedShortBy} more`;
  const medicineDetail = health.canGiveMedicine ? "Cure" : `Need ${health.medicineShortBy} more`;
  return (
    <div className="mv-care" role="group" aria-label="Care">
      <CareButton
        icon="basket"
        label={POD}
        detail={basket.isFull ? `${basketText} full` : basketText}
        fill={basket.fraction}
        disabled={!basket.canCollect}
        highlight={hint === "basket"}
        tone={basket.isFull ? "full" : undefined}
        ariaLabel={
          basket.canCollect
            ? `Collect the ${POD}, ${basketText} ${FOOD}${basket.isFull ? ", full" : ""}`
            : `${POD}, ${basketText} ${FOOD}, nothing to collect yet`
        }
        onClick={onCollect}
      />
      <CareButton
        icon="fullness"
        label="Feed"
        detail={feedDetail}
        cost={pet.feedCost}
        disabled={!pet.canFeed}
        highlight={hint === "feed"}
        ariaLabel={
          pet.canFeed
            ? `Feed: ${pet.feedCost} ${FOOD} for ${pet.feedXp} XP`
            : `Feed: ${pet.feedCost} ${FOOD} for ${pet.feedXp} XP. Need ${pet.feedShortBy} more ${FOOD}`
        }
        onClick={onFeed}
      />
      {health.sick && (
        <CareButton
          icon="medicine"
          label="Medicine"
          detail={medicineDetail}
          cost={health.medicineCost}
          disabled={!health.canGiveMedicine}
          highlight={false}
          tone="alert"
          ariaLabel={
            health.canGiveMedicine
              ? `Medicine: ${health.medicineCost} ${FOOD}, cures your pet`
              : `Medicine: ${health.medicineCost} ${FOOD}. Need ${health.medicineShortBy} more ${FOOD}`
          }
          onClick={onMedicine}
        />
      )}
    </div>
  );
}

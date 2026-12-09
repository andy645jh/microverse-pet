import type { MoodView, SatietyView } from "../simulation";
import { Icon } from "./icons/Icon";
import type { IconName } from "./icons/tablerIcons";

/** Radius and circumference of the gauge ring (viewBox 0 0 56 56, stroke 6). */
const R = 24;
const C = 2 * Math.PI * R;

type Tone = "ok" | "low" | "happy";

interface GaugeProps {
  label: string;
  /** What the state means, read out after the percentage ("hungry", "happy"). */
  word: string | null;
  icon: IconName;
  percent: number;
  fraction: number;
  tone: Tone;
  kind: "fullness" | "mood";
  onClick: () => void;
}

/** A round gauge: a ring filled to the value, an icon and the percentage in the middle. A button that
 * opens the Pet screen; its name reads the value ("Fullness 12%, hungry"). */
function Gauge({ label, word, icon, percent, fraction, tone, kind, onClick }: GaugeProps) {
  const filled = Math.max(0, Math.min(1, fraction)) * C;
  return (
    <button
      type="button"
      className={`mv-gauge mv-gauge-${kind} mv-gauge-${tone}`}
      aria-label={`${label} ${percent}%${word ? `, ${word}` : ""}. Open the Pet screen`}
      title={word ? `${label} ${percent}% (${word})` : `${label} ${percent}%`}
      onClick={onClick}
    >
      <svg className="mv-gauge-ring" viewBox="0 0 56 56" aria-hidden="true" focusable="false">
        <circle className="mv-gauge-track" cx="28" cy="28" r={R} />
        <circle className="mv-gauge-fill" cx="28" cy="28" r={R} strokeDasharray={`${filled} ${C}`} transform="rotate(-90 28 28)" />
      </svg>
      <span className="mv-gauge-body" aria-hidden="true">
        <Icon name={icon} size={18} />
        <span className="mv-gauge-num">{percent}%</span>
      </span>
    </button>
  );
}

interface Props {
  fullness: SatietyView;
  mood: MoodView;
  sick: boolean;
  /** Tapping a gauge opens the Pet screen (G-12 slice 5). */
  onOpenPet: () => void;
  /** D-10: today's goals, for the Goals button under the gauges. */
  goals: { done: number; total: number; claimable: number };
  onOpenGoals: () => void;
  /** C-08: items in the bag (shown on the Shop button), and opening the Shop. */
  bagCount: number;
  onOpenShop: () => void;
}

/**
 * G-12 slice 2: the pet's needs on Home, down the left edge. Fullness and Mood as round gauges (the
 * ring's colour and the mood face show the state), and an "Unwell" badge only while the pet is sick.
 */
export function NeedGauges({ fullness, mood, sick, onOpenPet, goals, onOpenGoals, bagCount, onOpenShop }: Props) {
  return (
    <div className="mv-gauges">
      <Gauge
        kind="fullness"
        label="Fullness"
        word={fullness.low ? "hungry" : null}
        icon="fullness"
        percent={fullness.percent}
        fraction={fullness.fraction}
        tone={fullness.low ? "low" : "ok"}
        onClick={onOpenPet}
      />
      <Gauge
        kind="mood"
        label="Mood"
        word={mood.level === "content" ? null : mood.level}
        icon={mood.level === "sad" ? "moodSad" : "mood"}
        percent={mood.percent}
        fraction={mood.fraction}
        tone={mood.level === "sad" ? "low" : mood.level === "happy" ? "happy" : "ok"}
        onClick={onOpenPet}
      />
      {goals.total > 0 && (
        <button
          type="button"
          className={`mv-goals-btn${goals.claimable > 0 ? " mv-goals-ready" : ""}`}
          aria-label={`Goals, ${goals.done} of ${goals.total} done${goals.claimable > 0 ? `, ${goals.claimable} to claim` : ""}`}
          onClick={onOpenGoals}
        >
          <Icon name="goals" size={18} />
          <span className="mv-goals-num" aria-hidden="true">
            {goals.done}/{goals.total}
          </span>
          {goals.claimable > 0 && (
            <span className="mv-goals-badge" aria-hidden="true">
              {goals.claimable}
            </span>
          )}
        </button>
      )}
      <button type="button" className="mv-goals-btn mv-shop-btn" aria-label={`Shop${bagCount > 0 ? `, ${bagCount} in your bag` : ""}`} onClick={onOpenShop}>
        <Icon name="shop" size={18} />
        <span className="mv-goals-num" aria-hidden="true">
          Shop
        </span>
        {bagCount > 0 && (
          <span className="mv-goals-badge mv-shop-badge" aria-hidden="true">
            {bagCount}
          </span>
        )}
      </button>
      {sick && (
        <span className="mv-sick" role="status">
          <Icon name="sick" size={16} />
          Unwell
        </span>
      )}
    </div>
  );
}

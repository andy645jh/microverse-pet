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
}

/** A round gauge: a ring filled to the value, an icon and the percentage in the middle. */
function Gauge({ label, word, icon, percent, fraction, tone, kind }: GaugeProps) {
  const filled = Math.max(0, Math.min(1, fraction)) * C;
  return (
    <div
      className={`mv-gauge mv-gauge-${kind} mv-gauge-${tone}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={word ? `${percent}%, ${word}` : `${percent}%`}
      title={word ? `${label} ${percent}% (${word})` : `${label} ${percent}%`}
    >
      <svg className="mv-gauge-ring" viewBox="0 0 56 56" aria-hidden="true" focusable="false">
        <circle className="mv-gauge-track" cx="28" cy="28" r={R} />
        <circle className="mv-gauge-fill" cx="28" cy="28" r={R} strokeDasharray={`${filled} ${C}`} transform="rotate(-90 28 28)" />
      </svg>
      <span className="mv-gauge-body" aria-hidden="true">
        <Icon name={icon} size={18} />
        <span className="mv-gauge-num">{percent}%</span>
      </span>
    </div>
  );
}

interface Props {
  fullness: SatietyView;
  mood: MoodView;
  sick: boolean;
}

/**
 * G-12 slice 2: the pet's needs on Home, down the left edge. Fullness and Mood as round gauges (the
 * ring's colour and the mood face show the state), and an "Unwell" badge only while the pet is sick.
 */
export function NeedGauges({ fullness, mood, sick }: Props) {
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
      />
      <Gauge
        kind="mood"
        label="Mood"
        word={mood.level === "content" ? null : mood.level}
        icon={mood.level === "sad" ? "moodSad" : "mood"}
        percent={mood.percent}
        fraction={mood.fraction}
        tone={mood.level === "sad" ? "low" : mood.level === "happy" ? "happy" : "ok"}
      />
      {sick && (
        <span className="mv-sick" role="status">
          <Icon name="sick" size={16} />
          Unwell
        </span>
      )}
    </div>
  );
}

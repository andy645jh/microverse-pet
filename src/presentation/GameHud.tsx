interface Props {
  /** Seconds left in the round, and the round's length. */
  timeLeft: number;
  duration: number;
  /** The round's counters, shown as small chips ("Lives 3", "Caught 5"); an alert chip is drawn in warning colours. */
  chips: readonly { label: string; value: number; alert?: boolean }[];
}

/**
 * G-12 slice 6: the minigame head-up display. A thin bar at the top of the game area that empties as
 * time runs out, then the round's counters as small chips.
 */
export function GameHud({ timeLeft, duration, chips }: Props) {
  const seconds = Math.max(0, Math.ceil(timeLeft));
  const fraction = duration > 0 ? Math.max(0, Math.min(1, timeLeft / duration)) : 0;
  return (
    <div className="mv-hud">
      <div
        className={`mv-hud-time${fraction <= 0.2 ? " mv-hud-time-low" : ""}`}
        role="progressbar"
        aria-label="Time left"
        aria-valuemin={0}
        aria-valuemax={duration}
        aria-valuenow={seconds}
        aria-valuetext={`${seconds} seconds`}
      >
        <span className="mv-hud-time-fill" style={{ width: `${fraction * 100}%` }} />
      </div>
      <div className="mv-hud-chips">
        <span className="mv-hud-chip mv-hud-secs" aria-hidden="true">
          {seconds}s
        </span>
        {chips.map((c) => (
          <span className={`mv-hud-chip${c.alert ? " mv-hud-chip-alert" : ""}`} key={c.label}>
            {c.label} <strong>{c.value}</strong>
          </span>
        ))}
      </div>
    </div>
  );
}

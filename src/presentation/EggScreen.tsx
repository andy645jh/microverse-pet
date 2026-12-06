import { useEffect, useRef, useState } from "react";

/** Taps it takes to open the egg. */
const TAPS_TO_HATCH = 3;
/** How long the egg bursts before the pet shows (no wait under reduced motion). */
const BURST_MS = 650;

const prefersReducedMotion = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

interface Props {
  /** The pet once the egg has opened (null before). */
  hatched: { name: string; stageName: string; image: string } | null;
  /** Open the egg: the game picks the kind of pet. */
  onHatch: () => void;
  /** The player has met the pet: go on to the game. */
  onDone: () => void;
}

/**
 * A new game starts here: an egg with a pet inside. Each tap cracks it a little more; the last one
 * opens it, the game picks the kind of pet at random, and the pet is shown before play begins.
 */
export function EggScreen({ hatched, onHatch, onDone }: Props) {
  const [taps, setTaps] = useState(0);
  const [bursting, setBursting] = useState(false);
  const [shake, setShake] = useState(0); // bumped on each tap to replay the shake
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const tap = () => {
    if (taps >= TAPS_TO_HATCH) return;
    const next = taps + 1;
    setTaps(next);
    setShake((n) => n + 1);
    if (next < TAPS_TO_HATCH) return;
    onHatch();
    if (prefersReducedMotion()) return;
    setBursting(true);
    timer.current = window.setTimeout(() => setBursting(false), BURST_MS);
  };

  const left = TAPS_TO_HATCH - taps;

  return (
    <div className="mv-egg-screen">
      {hatched !== null && !bursting ? (
        <section className="mv-card mv-egg-card mv-egg-reveal" role="dialog" aria-labelledby="mv-egg-title" aria-describedby="mv-egg-body">
          <img className="mv-egg-pet" src={hatched.image} alt="" draggable={false} />
          <h1 className="mv-egg-title" id="mv-egg-title">
            It&apos;s {/^[aeiou]/i.test(hatched.name) ? "an" : "a"} {hatched.name}!
          </h1>
          <p className="mv-egg-text" id="mv-egg-body">
            Your pet starts life as a tiny {hatched.stageName}. Feed it, play with it and watch it grow.
          </p>
          {/* Focus starts on the button, so keyboard and screen-reader users meet the pet first (G-08). */}
          <button type="button" className="mv-buy" onClick={onDone} autoFocus>
            Say hello
          </button>
        </section>
      ) : (
        <section className="mv-egg-card" aria-labelledby="mv-egg-title">
          <h1 className="mv-egg-title" id="mv-egg-title">
            A new egg!
          </h1>
          <p className="mv-egg-text">{taps === 0 ? "Something is moving inside this egg. Tap it to help it hatch!" : left > 0 ? "It's cracking! Keep going." : "Here it comes…"}</p>
          <button
            type="button"
            className={`mv-egg mv-egg-crack-${Math.min(taps, TAPS_TO_HATCH)}${bursting ? " mv-egg-burst" : ""}`}
            onClick={tap}
            disabled={taps >= TAPS_TO_HATCH}
            aria-label={left > 0 ? `Tap the egg. ${left} more ${left === 1 ? "tap" : "taps"} to hatch.` : "The egg is hatching"}
            autoFocus
          >
            <span key={shake} className={`mv-egg-shell${shake > 0 ? " mv-egg-shake" : ""}`}>
              <svg className="mv-egg-cracks" viewBox="0 0 100 130" aria-hidden="true">
                <path className="mv-egg-crack mv-egg-crack-a" d="M30 58 l8 7 l-5 8 l10 5 l-3 9" />
                <path className="mv-egg-crack mv-egg-crack-b" d="M72 50 l-7 9 l6 6 l-9 8" />
                <path className="mv-egg-crack mv-egg-crack-c" d="M8 66 l14 -4 l8 7 l12 -6 l10 7 l12 -7 l10 6 l12 -5 l7 3" />
              </svg>
            </span>
          </button>
          <p className="mv-egg-dots" aria-hidden="true">
            {Array.from({ length: TAPS_TO_HATCH }, (_, i) => (
              <span key={i} className={i < taps ? "mv-egg-dot mv-egg-dot-on" : "mv-egg-dot"} />
            ))}
          </p>
        </section>
      )}
    </div>
  );
}

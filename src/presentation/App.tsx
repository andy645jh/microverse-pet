import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import type { GameConfig, MinigameId } from "../config/gameConfig";
import type { GameStore } from "../integration/gameStore";
import { getPetWits } from "../game-core";
import { getEvolutionView, getPetView, getTutorialHint, metamorphosisInto } from "../progression";
import type { AwaySummary } from "../persistence";
import { getBasketView, getHealthView, getMinigameMenuView, getSkillsView, getMoodView, getPetLook, getSatietyView } from "../simulation";
import { BasketPanel } from "./BasketPanel";
import { BubbleFourGame } from "./BubbleFourGame";
import { CoachHint } from "./CoachHint";
import { EvolutionPanel } from "./EvolutionPanel";
import { FOOD, RESOURCE_NAME } from "./terms";
import { CatchGame } from "./CatchGame";
import { JuggleGame } from "./JuggleGame";
import { MinigamesPanel } from "./MinigamesPanel";
import { SkillsPanel, skillName } from "./SkillsPanel";
import { WorldView, type ReactionCue } from "./WorldView";
import type { MinigameResult } from "../rewards";
import { heldReaction, pickEventReaction, type PetReaction } from "../world/reactions";
import "./app.css";

const fmt = (n: number) => Math.floor(n).toLocaleString();

/** "5 min", "2 h 5 min" or "3 d 4 h". */
function formatAway(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${Math.max(1, minutes)} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ${minutes % 60} min`;
  return `${Math.floor(hours / 24)} d ${hours % 24} h`;
}

// Statistics is listed but not yet available (G-05).
const DESTINATIONS = ["World", "Skills", "Minigames", "Evolution", "Statistics"] as const;
type Destination = (typeof DESTINATIONS)[number];
const AVAILABLE = new Set<string>(["World", "Skills", "Minigames", "Evolution"]);
type View = "world" | "skills" | "minigames" | "evolution" | MinigameId;
/** The view each available destination opens. */
const DESTINATION_VIEW: Partial<Record<Destination, View>> = { World: "world", Skills: "skills", Minigames: "minigames", Evolution: "evolution" };
const GAME_NAME: Record<MinigameId, string> = { catch: "Catch", juggle: "Juggle", bubbleFour: "Bubble Four" };
/** The bottom-bar destination a view belongs to (a game belongs to Minigames). */
const destinationOf = (view: View): Destination =>
  view === "world" ? "World" : view === "skills" ? "Skills" : view === "evolution" ? "Evolution" : "Minigames";
const TOAST_MS = 3500;
/** When an evolution's toast appears: after the scene's badge (WorldScene.badge) has gone. */
const EVOLUTION_TOAST_DELAY_MS = 1500;
const METAMORPHOSIS_TOAST_DELAY_MS = 3200;
const prefersReducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const MOOD_HINT_COOLDOWN_MS = 5 * 60 * 1000;
const MOOD_WORD: Partial<Record<string, string>> = { sad: "Feeling down", happy: "Happy" };

export function App({ store, config, welcomeBack }: { store: GameStore; config: GameConfig; welcomeBack: AwaySummary | null }) {
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const [toast, setToast] = useState<string | null>(null);
  const [view, setView] = useState<View>("world");
  const [welcome, setWelcome] = useState(welcomeBack);
  // The top bar wraps onto more rows on narrow windows, and the bottom bar changes with the view.
  // Screens (Skills, Evolution, minigames) scroll only in the space between the two, never under them.
  const header = useRef<HTMLElement>(null);
  const footer = useRef<HTMLElement>(null);
  const [headerHeight, setHeaderHeight] = useState(96);
  const [footerHeight, setFooterHeight] = useState(64);
  useLayoutEffect(() => {
    const top = header.current;
    const bottom = footer.current;
    if (!top || !bottom) return;
    const measure = () => {
      setHeaderHeight(Math.ceil(top.getBoundingClientRect().bottom));
      setFooterHeight(Math.ceil(bottom.offsetHeight));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(top);
    observer.observe(bottom);
    return () => observer.disconnect();
  }, []);
  const { resources } = state;
  const pet = getPetView(state, config);
  const basket = getBasketView(state, config);
  const fullness = getSatietyView(state, config);
  const mood = getMoodView(state, config);
  const health = getHealthView(state, config);
  const look = getPetLook(state, config);
  const menus = { catch: getMinigameMenuView(state, config, "catch"), juggle: getMinigameMenuView(state, config, "juggle"), bubbleFour: getMinigameMenuView(state, config, "bubbleFour") };
  const activeSession = state.minigame.active;
  const playing = view !== "world" && view !== "skills" && view !== "minigames" && view !== "evolution" && activeSession?.game === view ? view : null;
  const screen = view === "world" ? null : view === "skills" || view === "evolution" ? view : (playing ?? "menu");
  const skills = getSkillsView(state, config);
  // G-07: one first-time hint at a time, on the World screen only, and not over the welcome-back card.
  const hint = view === "world" && !welcome ? getTutorialHint(state, config) : null;

  /** Leave the current view. Walking out of a round forfeits it. */
  const goTo = (next: View) => {
    if (playing && state.minigame.active) store.dispatch({ type: "ABANDON_MINIGAME" });
    setView(next);
  };
  const play = (game: MinigameId) => {
    if (store.dispatch({ type: "START_MINIGAME", game }).ok) setView(game);
  };
  const collect = (result: MinigameResult) => {
    if (!activeSession) return;
    if (store.dispatch({ type: "SUBMIT_MINIGAME_RESULT", sessionId: activeSession.sessionId, result }).ok) setView("minigames");
  };
  const quit = () => {
    store.dispatch({ type: "ABANDON_MINIGAME" });
    setView("minigames");
  };

  // B-14: the pet reacts to what the player did. A reaction earned on another screen (a skill, a
  // minigame) is held and plays on returning to the World screen, if that is soon (heldReaction).
  const [reaction, setReaction] = useState<ReactionCue | null>(null);
  const reactionCount = useRef(0);
  const viewNow = useRef(view);
  viewNow.current = view;
  const held = useRef<{ kind: PetReaction; at: number } | null>(null);
  useEffect(
    () =>
      store.onEvent((e) => {
        const kind = pickEventReaction(e);
        if (!kind) return;
        if (viewNow.current === "world") setReaction({ kind, id: ++reactionCount.current });
        else held.current = { kind, at: Date.now() };
      }),
    [store],
  );
  useEffect(() => {
    if (view !== "world") return;
    const kind = heldReaction(held.current, Date.now());
    held.current = null;
    if (kind) setReaction({ kind, id: ++reactionCount.current });
  }, [view]);

  // Announce evolutions and minigame rewards. These news messages take priority: a mood hint that
  // arrives while one is still showing (a feeding that evolves the pet and also cheers it up) waits.
  // An evolution's toast waits for the scene's own "Stage N!" or "Metamorphosis!" badge to float away,
  // so the two do not overlap; under reduced motion there is no badge animation and no wait.
  const newsUntil = useRef(0);
  const pendingNews = useRef<number | undefined>(undefined);
  useEffect(() => {
    const unsubscribe = store.onEvent((e) => {
      const announce = (text: string, delay = 0) => {
        window.clearTimeout(pendingNews.current);
        newsUntil.current = Date.now() + delay + TOAST_MS;
        if (delay === 0) setToast(text);
        else pendingNews.current = window.setTimeout(() => setToast(text), delay);
      };
      if (e.type === "PET_EVOLVED") {
        const name = config.stages[e.to - 1]?.name ?? "a new form";
        const metamorphosis = metamorphosisInto(e.from, e.to, config) !== null;
        const delay = prefersReducedMotion() ? 0 : metamorphosis ? METAMORPHOSIS_TOAST_DELAY_MS : EVOLUTION_TOAST_DELAY_MS;
        announce(metamorphosis ? `Metamorphosis! Your pet became a ${name}!` : `Evolved into ${name}!`, delay);
      }
      if (e.type === "MINIGAME_COMPLETED") {
        const gained = [e.biomass > 0 || e.research === 0 ? `+${e.biomass} ${FOOD}` : "", e.research > 0 ? `+${e.research} ${RESOURCE_NAME.research}` : ""];
        announce(`${gained.filter(Boolean).join(", ")} from ${GAME_NAME[e.game]}!`);
      }
      if (e.type === "MEDICINE_GIVEN") announce("Your pet feels better!");
      if (e.type === "SKILL_LEARNED") announce(`Your pet learned ${skillName(e.skill)} ${e.level}!`);
    });
    return () => {
      unsubscribe();
      window.clearTimeout(pendingNews.current);
    };
  }, [store, config]);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), TOAST_MS);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Tell the player when their pet turns hungry and when it falls sick (the starting values are
  // remembered, so loading a game that is already hungry or sick does not announce it again).
  const previousHealth = useRef({ sick: health.sick, hungry: health.hungry });
  useEffect(() => {
    const before = previousHealth.current;
    if (health.sick && !before.sick) setToast("Your pet feels unwell. Give it medicine.");
    else if (health.hungry && !before.hungry && !health.sick) setToast("Your pet is getting hungry. Feed it soon.");
    previousHealth.current = { sick: health.sick, hungry: health.hungry };
  }, [health.sick, health.hungry]);

  // Mood hints: only when the pet turns sad or happy from an ordinary state (coming out of hunger or
  // sickness already has its own message), and at most once per MOOD_HINT_COOLDOWN_MS each, so a mood
  // hovering at a threshold does not repeat itself. Loading a game in either state says nothing.
  const previousLook = useRef(look);
  const lastMoodHint = useRef<Partial<Record<"sad" | "happy", number>>>({});
  useEffect(() => {
    const before = previousLook.current;
    previousLook.current = look;
    if (look === before) return; // first render, or no change
    if ((look !== "sad" && look !== "happy") || (before !== "content" && before !== "sad" && before !== "happy")) return;
    const now = Date.now();
    if (now < newsUntil.current) return; // an evolution or reward message is showing; let it be read
    if (now - (lastMoodHint.current[look] ?? -Infinity) < MOOD_HINT_COOLDOWN_MS) return;
    lastMoodHint.current[look] = now;
    setToast(look === "sad" ? "Your pet is feeling down. Touch it or play a game." : "Your pet is happy!");
  }, [look]);

  const items = [
    { label: RESOURCE_NAME.biomass, value: resources.biomass, color: "var(--mv-biomass)" },
    { label: RESOURCE_NAME.energy, value: resources.energy, color: "var(--mv-energy)" },
    { label: RESOURCE_NAME.research, value: resources.research, color: "var(--mv-research)" },
  ];

  return (
    <div className="mv-root" style={{ "--mv-top-h": `${headerHeight}px`, "--mv-bottom-h": `${footerHeight}px` } as CSSProperties}>
      <WorldView stage={pet.stage} phase={pet.phase} look={look} reaction={reaction} onCellClick={() => store.dispatch({ type: "CELL_CLICKED" })} />

      {screen && (
        <div className="mv-screen">
          <div className="mv-screen-scroll">
            {screen === "catch" && activeSession ? (
              <CatchGame key={activeSession.sessionId} config={config} stage={pet.stage} onCollect={collect} onQuit={quit} />
            ) : screen === "juggle" && activeSession ? (
              <JuggleGame key={activeSession.sessionId} config={config} stage={pet.stage} onCollect={collect} onQuit={quit} />
            ) : screen === "bubbleFour" && activeSession ? (
              <BubbleFourGame
                key={activeSession.sessionId}
                config={config}
                stage={pet.stage}
                sessionId={activeSession.sessionId}
                wits={getPetWits(state)}
                onCollect={collect}
                onQuit={quit}
              />
            ) : screen === "evolution" ? (
              <EvolutionPanel view={getEvolutionView(state, config)} progress={pet.progress} />
            ) : screen === "skills" ? (
              <SkillsPanel skills={skills} research={resources.research} onLearn={(skill) => store.dispatch({ type: "LEARN_SKILL", skill })} />
            ) : (
              <MinigamesPanel menus={menus} onPlay={play} />
            )}
          </div>
        </div>
      )}

      <header ref={header} className="mv-overlay mv-top d-flex flex-wrap align-items-start justify-content-between gap-2">
        <div className="mv-pet">
          <span className="mv-pill">
            Stage {pet.stage}/{config.stages.length}: {pet.name}
          </span>
          <div
            className="mv-xp"
            role="progressbar"
            aria-label="Evolution progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(pet.progress * 100)}
          >
            <div className="mv-xp-fill" style={{ width: `${pet.progress * 100}%` }} />
          </div>
          <span className="mv-xp-text">
            {pet.isMaxStage ? "Fully evolved" : `XP ${fmt(pet.xpIntoStage)} / ${fmt(pet.xpForNextStage ?? 0)}`}
          </span>
          <div
            className={`mv-xp mv-fullness${health.hungry ? " mv-fullness-low" : ""}`}
            role="progressbar"
            aria-label="Fullness"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={fullness.percent}
          >
            <div className="mv-xp-fill mv-fullness-fill" style={{ width: `${fullness.fraction * 100}%` }} />
          </div>
          <span className="mv-xp-text">Fullness {fullness.percent}%</span>
          <span className="mv-xp-text">
            Mood {mood.percent}%{MOOD_WORD[look] ? ` · ${MOOD_WORD[look]}` : ""}
          </span>
          {health.sick && (
            <span className="mv-xp-text mv-unwell" role="status">
              Feeling unwell
            </span>
          )}
        </div>
        <div className="d-flex flex-wrap gap-2 justify-content-end" aria-label="Resources">
          {items.map((r) => (
            <span className="mv-pill" key={r.label}>
              <span className="mv-dot" style={{ background: r.color }} aria-hidden="true" />
              {r.label} {fmt(r.value)}
            </span>
          ))}
        </div>
      </header>

      <div className="mv-toast-wrap" role="status" aria-live="polite">
        {toast && <span className="mv-toast">{toast}</span>}
      </div>

      {welcome && (
        <div className="mv-welcome">
          <section className="mv-card text-center" role="dialog" aria-label="Welcome back">
            <h2 className="h5">Welcome back!</h2>
            <p className="small mb-3">
              You were away for {formatAway(welcome.awaySeconds)}.
              {Math.floor(welcome.basketGained) >= 1 && ` Your basket gathered ${fmt(welcome.basketGained)} food.`}
              {Math.floor(welcome.energyGained) >= 1 && ` You regained ${fmt(welcome.energyGained)} Energy.`}
              {Math.floor(welcome.satietyLost) >= 1 && " Your pet got a little hungry."}
              {welcome.becameSick && " Your pet isn't feeling well. Medicine will help."}
            </p>
            <button type="button" className="mv-buy" onClick={() => setWelcome(null)}>
              Nice!
            </button>
          </section>
        </div>
      )}

      <footer ref={footer} className="mv-overlay mv-bottom">
        {view === "world" && (
          <>
            {hint && (
              <CoachHint
                step={hint}
                onDismiss={() => store.dispatch({ type: "DISMISS_HINT", step: hint })}
                onSkipAll={() => store.dispatch({ type: "SKIP_TUTORIAL" })}
              />
            )}
            <div className="mv-actions">
              <BasketPanel view={basket} highlight={hint === "basket"} onCollect={() => store.dispatch({ type: "COLLECT_BASKET" })} />
              <button
                type="button"
                className={`mv-buy${hint === "feed" ? " mv-coach-target" : ""}`}
                disabled={!pet.canFeed}
                onClick={() => store.dispatch({ type: "FEED" })}
              >
                Feed: {pet.feedCost} {FOOD} for {pet.feedXp} XP
              </button>
              {health.sick && (
                <button
                  type="button"
                  className="mv-buy"
                  disabled={!health.canGiveMedicine}
                  onClick={() => store.dispatch({ type: "GIVE_MEDICINE" })}
                >
                  Medicine: {health.medicineCost} {FOOD}
                </button>
              )}
            </div>
          </>
        )}
        <nav className="mv-nav" aria-label="Destinations">
          {DESTINATIONS.map((d) => (
            <button
              key={d}
              type="button"
              className={`mv-nav-btn${hint === "minigames" && d === "Minigames" ? " mv-coach-target" : ""}`}
              disabled={!AVAILABLE.has(d)}
              aria-current={destinationOf(view) === d ? "page" : undefined}
              title={AVAILABLE.has(d) ? undefined : "Not available yet"}
              onClick={() => {
                const target = DESTINATION_VIEW[d];
                if (target) goTo(target);
              }}
            >
              {d}
            </button>
          ))}
        </nav>
      </footer>
    </div>
  );
}

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import type { GameConfig, MinigameId } from "../config/gameConfig";
import type { GameStore } from "../integration/gameStore";
import type { SaveSlot } from "../integration/saveSlot";
import { getPetWits } from "../game-core";
import {
  bagTotal,
  findSpecies,
  getDailyGoalsView,
  getEvolutionView,
  getPetProfileView,
  getPetView,
  getShopView,
  getSpecies,
  getTutorialHint,
  metamorphosisInto,
  stageName,
} from "../progression";
import type { AwaySummary } from "../persistence";
import { getBasketView, getHealthView, getTouchFoodView, getMinigameMenuView, getSkillsView, getMoodView, getPetLook, getSatietyView } from "../simulation";
import { CareBar } from "./CareBar";
import { BubbleFourGame } from "./BubbleFourGame";
import { CoachHint } from "./CoachHint";
import { EggScreen } from "./EggScreen";
import { EvolutionPanel } from "./EvolutionPanel";
import { FOOD, GAME_NAME, RESOURCE_NAME } from "./terms";
import { GoalsPanel, rewardText } from "./GoalsPanel";
import { Icon } from "./icons/Icon";
import type { IconName } from "./icons/tablerIcons";
import { CatchGame } from "./CatchGame";
import { JuggleGame } from "./JuggleGame";
import { DiveGame } from "./DiveGame";
import { MinigamesPanel } from "./MinigamesPanel";
import { NeedGauges } from "./NeedGauges";
import { PetPanel } from "./PetPanel";
import { SettingsPanel } from "./SettingsPanel";
import { ShopPanel, aItem, itemName } from "./ShopPanel";
import { SkillsPanel, skillName } from "./SkillsPanel";
import { TopBar } from "./TopBar";
import { WelcomeCard } from "./WelcomeCard";
import { stageIcon } from "./stageImage";
import { WorldView, type ReactionCue } from "./WorldView";
import type { MinigameResult } from "../rewards";
import { heldReaction, pickEventReaction, type PetReaction } from "../world/reactions";
import "./app.css";

// G-12 slice 4 (G-06 decision): the tab bar. Pet opens the pet's profile (slice 5, G-05).
const DESTINATIONS = ["Home", "Skills", "Games", "Evolution", "Pet"] as const;
type Destination = (typeof DESTINATIONS)[number];
const TAB_ICON: Record<Destination, IconName> = { Home: "home", Skills: "skills", Games: "games", Evolution: "evolution", Pet: "pet" };
type View = "world" | "skills" | "minigames" | "evolution" | "pet" | "goals" | "shop" | "settings" | MinigameId;
/** The view each available destination opens. */
const DESTINATION_VIEW: Record<Destination, View> = { Home: "world", Skills: "skills", Games: "minigames", Evolution: "evolution", Pet: "pet" };
/** The tab a view belongs to (a game belongs to Games; Goals, opened from Home, to Home; Settings, from the top bar's gear, to none). */
const destinationOf = (view: View): Destination | null =>
  view === "settings" ? null :
  view === "world" || view === "goals" || view === "shop"
    ? "Home"
    : view === "skills"
      ? "Skills"
      : view === "evolution"
        ? "Evolution"
        : view === "pet"
          ? "Pet"
          : "Games";
const TOAST_MS = 3500;
/** When an evolution's toast appears: after the scene's badge (WorldScene.badge) has gone. */
const EVOLUTION_TOAST_DELAY_MS = 1500;
const METAMORPHOSIS_TOAST_DELAY_MS = 3200;
const prefersReducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const MOOD_HINT_COOLDOWN_MS = 5 * 60 * 1000;
/** A wait in game time, rounded for reading: "about 24 minutes", "about 2 hours". */
const waitText = (seconds: number): string => {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  if (minutes < 60) return minutes === 1 ? "about a minute" : `about ${minutes} minutes`;
  const hours = Math.round(minutes / 60);
  return hours === 1 ? "about an hour" : `about ${hours} hours`;
};

interface AppProps {
  store: GameStore;
  config: GameConfig;
  welcomeBack: AwaySummary | null;
  /** F-07, F-08, F-10: export, import, start over, and whether saving works. */
  saves: SaveSlot;
}

export function App({ store, config, welcomeBack, saves }: AppProps) {
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const saveStatus = useSyncExternalStore(saves.subscribeStatus, saves.getStatus);
  const [toast, setToast] = useState<string | null>(null);
  const [view, setView] = useState<View>("world");
  const [welcome, setWelcome] = useState(welcomeBack);
  // A new game opens on the egg. It stays up after hatching until the player has met the pet.
  const [eggOpen, setEggOpen] = useState(state.pet.species === null);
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
  const menus = { catch: getMinigameMenuView(state, config, "catch"), juggle: getMinigameMenuView(state, config, "juggle"), bubbleFour: getMinigameMenuView(state, config, "bubbleFour"), dive: getMinigameMenuView(state, config, "dive") };
  const activeSession = state.minigame.active;
  const playing = view === "catch" || view === "juggle" || view === "bubbleFour" || view === "dive" ? (activeSession?.game === view ? view : null) : null;
  const screen = view === "world" ? null : view === "skills" || view === "evolution" || view === "pet" || view === "goals" || view === "shop" || view === "settings" ? view : (playing ?? "menu");
  const goals = getDailyGoalsView(state, config);
  const skills = getSkillsView(state, config);
  // G-07: one first-time hint at a time, on the World screen only, and not over the welcome-back card.
  const hint = view === "world" && !welcome && !eggOpen ? getTutorialHint(state, config) : null;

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
  const lastNews = useRef({ text: "", at: -Infinity });
  const midnightPay = useRef<{ parts: string[]; at: number }>({ parts: [], at: -Infinity });
  useEffect(() => {
    const unsubscribe = store.onEvent((e) => {
      const announce = (text: string, delay = 0) => {
        window.clearTimeout(pendingNews.current);
        newsUntil.current = Date.now() + delay + TOAST_MS;
        // News from one action (a round's reward, and the goal it finished) shows as one message.
        const now = Date.now();
        if (delay === 0 && now - lastNews.current.at < 50) text = `${lastNews.current.text} ${text}`;
        if (delay === 0) lastNews.current = { text, at: now };
        if (delay === 0) setToast(text);
        else pendingNews.current = window.setTimeout(() => setToast(text), delay);
      };
      if (e.type === "PET_EVOLVED") {
        const name = stageName(getSpecies(store.getSnapshot(), config), e.to);
        const metamorphosis = metamorphosisInto(e.from, e.to, config) !== null;
        const delay = prefersReducedMotion() ? 0 : metamorphosis ? METAMORPHOSIS_TOAST_DELAY_MS : EVOLUTION_TOAST_DELAY_MS;
        announce(metamorphosis ? `Metamorphosis! Your pet became a ${name}!` : `Evolved into ${name}!`, delay);
      }
      if (e.type === "MINIGAME_COMPLETED") {
        const gained = [e.biomass > 0 || e.research === 0 ? `+${e.biomass} ${FOOD}` : "", e.research > 0 ? `+${e.research} ${RESOURCE_NAME.research}` : ""];
        const found = e.items?.length ? ` Found ${e.items.map(aItem).join(" and ")}!` : "";
        announce(`${gained.filter(Boolean).join(", ")} from ${GAME_NAME[e.game]}!${found}`);
      }
      if (e.type === "MEDICINE_GIVEN") announce("Your pet feels better!");
      if (e.type === "ITEM_BOUGHT") announce(`Bought ${aItem(e.item)}.`);
      if (e.type === "ITEM_USED") announce(`Your pet enjoyed the ${itemName(e.item)}!`);
      // D-10: a finished goal, and what a claim paid (the Goals screen shows the claim too, but the
      // top bar's numbers change, so say where from). Goals paid at midnight are told the same way.
      if (e.type === "DAILY_GOAL_COMPLETED") announce("Goal done! Claim your reward in Goals.");
      if (e.type === "DAILY_GOAL_CLAIMED" && !e.automatic) announce(`${rewardText(e.reward)} from a goal!`);
      if (e.type === "DAILY_GOAL_CLAIMED" && e.automatic) {
        // Midnight pays every unclaimed goal at once: one message for all of them.
        const now = Date.now();
        const paid = now - midnightPay.current.at < 50 ? [...midnightPay.current.parts, rewardText(e.reward)] : [rewardText(e.reward)];
        midnightPay.current = { parts: paid, at: now };
        lastNews.current = { text: "", at: -Infinity };
        announce(`${paid.join(", ")} from yesterday's goals!`);
      }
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

  // C-06: touching shares food only from a small pool that refills slowly. The first touch that finds
  // it empty says so once (and when it shares again); the hint can come again after food is shared.
  const emptyPoolTold = useRef(false);
  const touchPet = (): number => {
    const result = store.dispatch({ type: "CELL_CLICKED" });
    const gained = result.ok
      ? result.events.reduce((sum, e) => (e.type === "RESOURCE_GAINED" && e.source === "cell_click" ? sum + e.amount : sum), 0)
      : 0;
    if (gained > 0) emptyPoolTold.current = false;
    else if (!emptyPoolTold.current && Date.now() >= newsUntil.current) {
      emptyPoolTold.current = true;
      const touchFood = getTouchFoodView(store.getSnapshot(), config);
      setToast(`Your pet has shared all its ${FOOD} for now. More in ${waitText(touchFood.secondsToNext)}; touches still cheer it up.`);
    }
    return gained;
  };

  if (eggOpen) {
    const hatched = state.pet.species === null ? null : { name: pet.speciesName, stageName: pet.name, image: stageIcon(pet.species, pet.stage) };
    return <EggScreen hatched={hatched} onHatch={() => store.dispatch({ type: "HATCH", roll: Math.random() })} onDone={() => setEggOpen(false)} />;
  }

  return (
    <div className="mv-root" style={{ "--mv-top-h": `${headerHeight}px`, "--mv-bottom-h": `${footerHeight}px` } as CSSProperties}>
      <WorldView key={pet.species} species={pet.species} stage={pet.stage} phase={pet.phase} look={look} reaction={reaction} onCellClick={touchPet} />

      {/* The top bar comes before the screens so keyboard focus meets it first, as the eye does (G-08). */}
      <TopBar ref={header} pet={pet} stageCount={config.stages.length} resources={resources} onOpenPet={() => goTo("pet")} onOpenSettings={() => goTo("settings")} settingsOpen={view === "settings"} />

      {screen && (
        <div className="mv-screen">
          <div className="mv-screen-scroll">
            {screen === "catch" && activeSession ? (
              <CatchGame key={activeSession.sessionId} config={config} stage={pet.stage} species={pet.species} onCollect={collect} onQuit={quit} />
            ) : screen === "juggle" && activeSession ? (
              <JuggleGame key={activeSession.sessionId} config={config} stage={pet.stage} species={pet.species} onCollect={collect} onQuit={quit} />
            ) : screen === "dive" && activeSession ? (
              <DiveGame
                key={activeSession.sessionId}
                config={config}
                stage={pet.stage}
                species={pet.species}
                sessionId={activeSession.sessionId}
                onCollect={collect}
                onQuit={quit}
              />
            ) : screen === "bubbleFour" && activeSession ? (
              <BubbleFourGame
                key={activeSession.sessionId}
                config={config}
                stage={pet.stage}
                species={pet.species}
                sessionId={activeSession.sessionId}
                wits={getPetWits(state)}
                onCollect={collect}
                onQuit={quit}
              />
            ) : screen === "goals" ? (
              <GoalsPanel view={goals} onClaim={(id) => store.dispatch({ type: "CLAIM_DAILY_GOAL", id })} />
            ) : screen === "shop" ? (
              <ShopPanel
                items={getShopView(state, config)}
                food={resources.biomass}
                sick={health.sick}
                onBuy={(item) => store.dispatch({ type: "BUY_ITEM", item })}
                onUse={(item) => store.dispatch({ type: "USE_ITEM", item })}
              />
            ) : screen === "pet" ? (
              <PetPanel view={getPetProfileView(state, config)} />
            ) : screen === "settings" ? (
              <SettingsPanel
                saves={saves}
                status={saveStatus}
                stageLabel={(stage, species) => (species === null ? "the egg" : `stage ${stage}, ${stageName(findSpecies(species, config), stage)}`)}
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

      {view === "world" && (
        <div className="mv-overlay mv-needs" style={{ top: headerHeight }}>
          <NeedGauges
            fullness={fullness}
            mood={mood}
            sick={health.sick}
            onOpenPet={() => goTo("pet")}
            goals={{ done: goals.doneCount, total: goals.goals.length, claimable: goals.claimableCount }}
            onOpenGoals={() => goTo("goals")}
            bagCount={bagTotal(state)}
            onOpenShop={() => goTo("shop")}
          />
        </div>
      )}

      <div className="mv-toast-wrap" role="status" aria-live="polite">
        {/* F-10: while saving fails, say so (except on Settings, which shows it with the backup button). */}
        {saveStatus === "failing" && view !== "settings" && (
          <p className="mv-save-warn">
            <Icon name="alert" size={18} />
            Your progress is not being saved.
            <button type="button" className="mv-save-warn-btn" onClick={() => goTo("settings")}>
              Back up
            </button>
          </p>
        )}
        {toast && <span className="mv-toast">{toast}</span>}
      </div>

      {welcome && <WelcomeCard summary={welcome} stage={pet.stage} species={pet.species} onClose={() => setWelcome(null)} />}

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
            <CareBar
              pet={pet}
              basket={basket}
              health={health}
              hint={hint}
              onCollect={() => store.dispatch({ type: "COLLECT_BASKET" })}
              onFeed={() => store.dispatch({ type: "FEED" })}
              onMedicine={() => store.dispatch({ type: "GIVE_MEDICINE" })}
            />
          </>
        )}
        <nav className="mv-nav" aria-label="Destinations">
          {DESTINATIONS.map((d) => (
            <button
              key={d}
              type="button"
              className={`mv-nav-btn${hint === "minigames" && d === "Games" ? " mv-coach-target" : ""}`}
              aria-current={destinationOf(view) === d ? "page" : undefined}
              onClick={() => goTo(DESTINATION_VIEW[d])}
            >
              <Icon name={TAB_ICON[d]} size={22} />
              <span className="mv-nav-label">{d}</span>
            </button>
          ))}
        </nav>
      </footer>
    </div>
  );
}

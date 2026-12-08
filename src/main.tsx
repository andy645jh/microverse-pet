import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "bootstrap/dist/css/bootstrap.min.css";
// G-12 slice 7: the game font, bundled (SIL Open Font Licence; see docs/ASSET_SOURCES.md).
import "@fontsource-variable/nunito";
import { DEFAULT_CONFIG } from "./config/gameConfig";
import { createAutosaver } from "./integration/autosave";
import { createDayClock } from "./integration/dayClock";
import { createGameStore } from "./integration/gameStore";
import { createLocalStorageAdapter, getBrowserStorage } from "./integration/localStorageAdapter";
import { createSaveSlot } from "./integration/saveSlot";
import { createTicker } from "./integration/ticker";
import { restoreGame } from "./persistence";
import { App } from "./presentation/App";

const storage = createLocalStorageAdapter(getBrowserStorage(), "microverse.save");

// Start from the saved game, brought up to date with the time spent away, or from a new game.
const restored = restoreGame(storage.load(), Date.now(), DEFAULT_CONFIG);
if (restored.backupRaw !== null) storage.saveBackup(restored.backupRaw); // never destroy an unreadable save, or the original of a migrated one

const store = createGameStore(restored.state, DEFAULT_CONFIG);
// F-07, F-08, F-10: export, import and start over, and whether saving works.
let stopAutosave = () => {};
const saveSlot = createSaveSlot({
  store,
  storage,
  config: DEFAULT_CONFIG,
  now: () => new Date(),
  reload: () => location.reload(),
  stopAutosave: () => stopAutosave(),
});
const autosaver = createAutosaver(store, storage, () => Date.now(), saveSlot.report);
stopAutosave = () => autosaver.dispose();
autosaver.flush(true);

// E-33: while the page is hidden, or after a few minutes without input, the player is not there, so
// time passes under the gentler away rules (as when a save is restored): a tab left open all day
// never leaves the pet in trouble.
let lastInputAt = performance.now();
const markInput = () => (lastInputAt = performance.now());
const INPUT_EVENTS = ["pointerdown", "pointermove", "keydown", "wheel"] as const;
INPUT_EVENTS.forEach((type) => window.addEventListener(type, markInput, { passive: true }));
const isAway = () =>
  document.visibilityState === "hidden" || performance.now() - lastInputAt > DEFAULT_CONFIG.away.idleSeconds * 1000;

// Playtesting only: on the dev server, ?speed=60 makes one real minute count as an hour of game time
// (the live clock only; time with the game closed still counts as it was).
const speed = import.meta.env.DEV ? Math.max(1, Number(new URLSearchParams(location.search).get("speed")) || 1) : 1;
if (speed > 1) document.title = `[x${speed}] ${document.title}`;

// Passive progress: apply the real elapsed time a few times per second. A long step is safe because
// the basket and Energy caps (and the away limit) bound what time can add.
const ticker = createTicker(store, { now: () => performance.now() * speed, maxStepSeconds: DEFAULT_CONFIG.away.maxSeconds, isAway });
// D-10: today's goals from the first tick on, and new ones after the player's local midnight.
const dayClock = createDayClock(store, () => new Date());
const tickTimer = window.setInterval(() => {
  ticker.tick();
  dayClock.check();
}, 250);
const saveTimer = window.setInterval(() => autosaver.flush(), 5000);

// Save right away when the page is hidden or closing, so little is lost.
const saveNow = () => autosaver.flush(true);
const onVisibility = () => {
  if (document.visibilityState === "hidden") saveNow();
};
window.addEventListener("pagehide", saveNow);
document.addEventListener("visibilitychange", onVisibility);

import.meta.hot?.dispose(() => {
  window.clearInterval(tickTimer);
  window.clearInterval(saveTimer);
  window.removeEventListener("pagehide", saveNow);
  document.removeEventListener("visibilitychange", onVisibility);
  INPUT_EVENTS.forEach((type) => window.removeEventListener(type, markInput));
  autosaver.dispose();
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App store={store} config={DEFAULT_CONFIG} welcomeBack={restored.welcomeBack} saves={saveSlot} />
  </StrictMode>,
);

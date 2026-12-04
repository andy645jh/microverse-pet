import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "bootstrap/dist/css/bootstrap.min.css";
import { DEFAULT_CONFIG } from "./config/gameConfig";
import { createAutosaver } from "./integration/autosave";
import { createGameStore } from "./integration/gameStore";
import { createLocalStorageAdapter, getBrowserStorage } from "./integration/localStorageAdapter";
import { createTicker } from "./integration/ticker";
import { restoreGame } from "./persistence";
import { App } from "./presentation/App";

const storage = createLocalStorageAdapter(getBrowserStorage(), "microverse.save");

// Start from the saved game, brought up to date with the time spent away, or from a new game.
const restored = restoreGame(storage.load(), Date.now(), DEFAULT_CONFIG);
if (restored.backupRaw !== null) storage.saveBackup(restored.backupRaw); // never destroy an unreadable save

const store = createGameStore(restored.state, DEFAULT_CONFIG);
const autosaver = createAutosaver(store, storage, () => Date.now());
autosaver.flush(true);

// Passive progress: apply the real elapsed time a few times per second. A long step is safe because
// the basket and Energy caps (and the away limit) bound what time can add.
const ticker = createTicker(store, { now: () => performance.now(), maxStepSeconds: DEFAULT_CONFIG.away.maxSeconds });
const tickTimer = window.setInterval(() => ticker.tick(), 250);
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
  autosaver.dispose();
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App store={store} config={DEFAULT_CONFIG} welcomeBack={restored.welcomeBack} />
  </StrictMode>,
);

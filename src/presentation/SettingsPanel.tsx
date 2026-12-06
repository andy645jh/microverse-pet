import { useRef, useState, type ChangeEvent } from "react";
import type { SaveSlot, SaveStatus } from "../integration/saveSlot";
import type { ImportPreview } from "../persistence";
import { Icon } from "./icons/Icon";
import { ScreenHeader } from "./ScreenHeader";

type Confirm = { kind: "new" } | { kind: "import"; text: string; preview: ImportPreview } | null;

const IMPORT_PROBLEM = {
  too_large: "That file is far too big to be a save.",
  not_a_save: "That file is not a MICROVERSE Pet save, or it is damaged.",
  newer_version: "That save comes from a newer version of the game.",
} as const;

interface Props {
  saves: Pick<SaveSlot, "exportSave" | "checkImport" | "replaceWith">;
  status: SaveStatus;
  /** "Stage 4, Bubble Colony" for an import preview. */
  stageLabel: (stage: number, species: string | null) => string;
}

/** Starts a download of a text file. */
function download(fileName: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * F-07, F-08, F-10: the Settings screen, opened from the Pet screen. Back up the pet to a file, load a
 * backup, or start over with a new pet. Replacing the pet always asks first.
 */
export function SettingsPanel({ saves, status, stageLabel }: Props) {
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [note, setNote] = useState<{ text: string; warn: boolean } | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  const exportNow = () => {
    const file = saves.exportSave();
    download(file.fileName, file.text);
    setNote({ text: `Saved a backup as ${file.fileName}.`, warn: false });
  };
  const pickFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // the same file can be picked again
    if (!file) return;
    const checked = saves.checkImport(await file.text());
    if (!checked.ok) {
      setConfirm(null);
      setNote({ text: IMPORT_PROBLEM[checked.reason], warn: true });
      return;
    }
    setNote(null);
    setConfirm({ kind: "import", text: checked.text, preview: checked.preview });
  };
  const replace = () => {
    if (!confirm) return;
    const done = saves.replaceWith(confirm.kind === "new" ? { kind: "new" } : { kind: "import", text: confirm.text });
    // On success the page reloads. A failure means storage refused the write: nothing changed.
    if (!done) setNote({ text: "Could not save the change: this browser is not letting the game save. Nothing was changed.", warn: true });
    setConfirm(null);
  };

  return (
    <section className="mv-screen-body" aria-labelledby="mv-settings-title">
      <ScreenHeader id="mv-settings-title" icon="settings" title="Settings" />
      {status === "failing" && (
        <p className="mv-save-warn" role="alert">
          <Icon name="alert" size={18} />
          Your progress is not being saved right now (storage is full or blocked). Save a backup below to keep it.
        </p>
      )}
      <div className="mv-items">
        <article className="mv-item" aria-labelledby="mv-backup-title">
          <div className="mv-item-head">
            <span className="mv-item-icon" aria-hidden="true">
              <Icon name="download" size={22} />
            </span>
            <h3 className="mv-item-title" id="mv-backup-title">
              Back up your pet
            </h3>
          </div>
          <p className="mv-item-text">Save your pet as a file, and load it again later or in another browser. A good idea before clearing browser data.</p>
          <div className="mv-item-foot mv-settings-actions">
            <button type="button" className="mv-buy" onClick={exportNow}>
              <Icon name="download" size={18} />
              Save backup
            </button>
            <button type="button" className="mv-buy mv-buy-quiet" onClick={() => picker.current?.click()}>
              <Icon name="upload" size={18} />
              Load backup
            </button>
            <input ref={picker} type="file" accept=".json,application/json" hidden onChange={pickFile} />
          </div>
        </article>

        <article className="mv-item" aria-labelledby="mv-restart-title">
          <div className="mv-item-head">
            <span className="mv-item-icon" aria-hidden="true">
              <Icon name="restart" size={22} />
            </span>
            <h3 className="mv-item-title" id="mv-restart-title">
              Start over
            </h3>
          </div>
          <p className="mv-item-text">Begin again with a new single cell. Your current pet, its stage, skills and resources are replaced.</p>
          <div className="mv-item-foot mv-settings-actions">
            <button type="button" className="mv-buy mv-buy-danger" onClick={() => (setNote(null), setConfirm({ kind: "new" }))}>
              <Icon name="restart" size={18} />
              Start over
            </button>
          </div>
        </article>
      </div>

      {note && (
        <p className={`mv-settings-note${note.warn ? " mv-settings-note-warn" : ""}`} role="status">
          {note.text}
        </p>
      )}

      {confirm && (
        <div
          className="mv-welcome"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mv-confirm-title"
          onKeyDown={(e) => e.key === "Escape" && setConfirm(null)}
        >
          <div className="mv-card mv-confirm">
            <h3 className="mv-welcome-title" id="mv-confirm-title">
              {confirm.kind === "new" ? "Start over?" : "Load this backup?"}
            </h3>
            <p className="mv-confirm-text">
              {confirm.kind === "new"
                ? "Your pet is replaced by a new egg. This cannot be undone here, so save a backup first if you might want it back."
                : `It holds a pet at ${stageLabel(confirm.preview.stage, confirm.preview.species)}, saved ${new Date(confirm.preview.savedAt).toLocaleString()}. It replaces your current pet.`}
            </p>
            <div className="mv-confirm-actions">
              <button type="button" className="mv-buy mv-buy-quiet" onClick={() => setConfirm(null)} autoFocus>
                Cancel
              </button>
              <button type="button" className={`mv-buy${confirm.kind === "new" ? " mv-buy-danger" : ""}`} onClick={replace}>
                {confirm.kind === "new" ? "Yes, start over" : "Load it"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

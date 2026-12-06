import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG, type GameConfig } from "../../src/config/gameConfig";
import { applyCommand, createInitialState } from "../../src/game-core";
import { parseSave, sanitizeState, serializeSave } from "../../src/persistence";
import { freshSave } from "../../src/persistence/saveFile";
import { findSpecies, getEvolutionView, getPetView, pickSpecies, stageName } from "../../src/progression";

const C = DEFAULT_CONFIG;
/** Three kinds: two plain, one twice as likely. */
const THREE: GameConfig = {
  ...C,
  species: [
    { id: "aqua", name: "Aqua", stageNames: C.species[0]!.stageNames, weight: 1 },
    { id: "leafy", name: "Leafy", stageNames: C.species[0]!.stageNames.map((n) => `Leafy ${n}`), weight: 2 },
    { id: "ember", name: "Ember", stageNames: C.species[0]!.stageNames, weight: 1 },
  ],
};

describe("the list of pets (config.species)", () => {
  it("gives every kind a unique id, a name for each stage and a weight above 0", () => {
    expect(C.species.length).toBeGreaterThan(0);
    expect(new Set(C.species.map((s) => s.id)).size).toBe(C.species.length);
    for (const kind of C.species) {
      expect(kind.id).toMatch(/^[a-z0-9-]+$/); // a folder name and a save value
      expect(kind.stageNames).toHaveLength(C.stages.length);
      expect(kind.stageNames.every((n) => n.trim().length > 0)).toBe(true);
      expect(kind.weight).toBeGreaterThan(0);
    }
  });
  it("has all 15 pictures and icons of every kind in public/assets/pets/<id>/", () => {
    for (const kind of C.species) {
      for (const stage of C.stages) {
        for (const prefix of ["stage", "icon"]) {
          const file = path.join("public", "assets", "pets", kind.id, `${prefix}-${String(stage.id).padStart(2, "0")}.png`);
          expect(existsSync(file), `${file} is missing`).toBe(true);
        }
      }
    }
  });
});

describe("pickSpecies", () => {
  it("splits the roll by weight, in list order", () => {
    // aqua: 0 to 0.25, leafy: 0.25 to 0.75, ember: 0.75 to 1
    expect(pickSpecies(0, THREE).id).toBe("aqua");
    expect(pickSpecies(0.24, THREE).id).toBe("aqua");
    expect(pickSpecies(0.25, THREE).id).toBe("leafy");
    expect(pickSpecies(0.74, THREE).id).toBe("leafy");
    expect(pickSpecies(0.75, THREE).id).toBe("ember");
    expect(pickSpecies(0.9999, THREE).id).toBe("ember");
  });
  it("gives each kind about its share over many rolls", () => {
    const counts: Record<string, number> = {};
    for (let i = 0; i < 1000; i++) {
      const id = pickSpecies(i / 1000, THREE).id;
      counts[id] = (counts[id] ?? 0) + 1;
    }
    expect(counts).toEqual({ aqua: 250, leafy: 500, ember: 250 });
  });
  it("never picks a kind with no weight", () => {
    const off: GameConfig = { ...THREE, species: THREE.species.map((s) => (s.id === "leafy" ? { ...s, weight: 0 } : s)) };
    for (let i = 0; i < 100; i++) expect(pickSpecies(i / 100, off).id).not.toBe("leafy");
  });
});

describe("HATCH", () => {
  it("opens the egg of a new game and picks the kind from the roll", () => {
    const egg = createInitialState(THREE);
    expect(egg.pet.species).toBeNull();
    const r = applyCommand(egg, { type: "HATCH", roll: 0.5 }, THREE);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.pet).toEqual({ stage: 1, xp: 0, species: "leafy" });
    expect(r.events).toEqual([{ type: "PET_HATCHED", species: "leafy" }]);
  });
  it("cannot hatch twice", () => {
    const hatched = { ...createInitialState(C), pet: { stage: 1, xp: 0, species: "aqua" } };
    const r = applyCommand(hatched, { type: "HATCH", roll: 0.1 }, C);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe("ALREADY_HATCHED");
  });
  it("refuses a roll outside 0 up to 1", () => {
    for (const roll of [-0.1, 1, 2, Number.NaN, Number.POSITIVE_INFINITY]) {
      const r = applyCommand(createInitialState(C), { type: "HATCH", roll }, C);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error.code).toBe("INVALID_ROLL");
    }
  });
});

describe("names and views follow the kind", () => {
  it("names each stage from the pet's own kind", () => {
    const leafy = { ...createInitialState(THREE), pet: { stage: 2, xp: 20, species: "leafy" } };
    const view = getPetView(leafy, THREE);
    expect(view).toMatchObject({ species: "leafy", speciesName: "Leafy", hatched: true, name: `Leafy ${C.species[0]!.stageNames[1]}` });
    const evolution = getEvolutionView(leafy, THREE);
    expect(evolution.species).toBe("leafy");
    expect(evolution.phases[0]!.stages[0]!.name).toBe(stageName(findSpecies("leafy", THREE), 1));
  });
  it("shows the first kind while the pet is still an egg", () => {
    const view = getPetView(createInitialState(THREE), THREE);
    expect(view).toMatchObject({ species: "aqua", hatched: false });
  });
});

describe("saving the kind", () => {
  it("keeps the kind, and an egg, through a save", () => {
    for (const species of ["leafy", null]) {
      const s = { ...createInitialState(THREE), pet: { stage: 1, xp: 0, species } };
      const r = parseSave(serializeSave(s, 1000), THREE);
      expect(r.ok && r.state.pet.species).toBe(species);
    }
  });
  it("loads a pet saved before kinds existed as the first kind (aqua)", () => {
    const old = JSON.parse(JSON.stringify(createInitialState(C)));
    old.pet = { stage: 6, xp: 210 };
    expect(sanitizeState(old, C)?.pet).toEqual({ stage: 6, xp: 210, species: "aqua" });
  });
  it("keeps a pet whose kind this version does not know, as the first kind", () => {
    const s = { ...createInitialState(C), pet: { stage: 3, xp: 60, species: "from-a-newer-game" } };
    expect(sanitizeState(JSON.parse(JSON.stringify(s)), C)?.pet.species).toBe("aqua");
  });
  it("rejects a kind that is not text or null", () => {
    const s = JSON.parse(JSON.stringify(createInitialState(C)));
    s.pet.species = 7;
    expect(sanitizeState(s, C)).toBeNull();
  });
  it("starts over with a new egg", () => {
    const r = parseSave(freshSave(C, 1000), C);
    expect(r.ok && r.state.pet.species).toBeNull();
  });
});

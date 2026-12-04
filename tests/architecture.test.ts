import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** Core dependency rule: domain code must not touch React, Phaser, Bootstrap, DOM or storage. */
const DOMAIN_DIRS = ["config", "game-core", "simulation", "progression", "rewards", "minigames", "persistence"];
const FORBIDDEN_IMPORTS = /from\s+["'](react|react-dom|phaser|bootstrap)[^"']*["']/;
const FORBIDDEN_GLOBALS = /\b(window|document|localStorage|sessionStorage|navigator)\b/;

function sourceFiles(dir: string): string[] {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return [];
  }
  return entries.flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return sourceFiles(p);
    return /\.(ts|tsx)$/.test(name) ? [p] : [];
  });
}

describe("architecture boundaries", () => {
  for (const dir of DOMAIN_DIRS) {
    for (const file of sourceFiles(join("src", dir))) {
      it(`${file} has no UI/engine/browser dependencies`, () => {
        // strip comments so documentation can mention these names
        const code = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
        expect(code).not.toMatch(FORBIDDEN_IMPORTS);
        expect(code).not.toMatch(FORBIDDEN_GLOBALS);
      });
    }
  }

  it("finds at least one domain file to check (guards against a silently empty test)", () => {
    expect(DOMAIN_DIRS.flatMap((d) => sourceFiles(join("src", d))).length).toBeGreaterThan(0);
  });
});

import { describe, expect, it } from "vitest";
import { createLocalStorageAdapter } from "../../src/integration/localStorageAdapter";

function fakeStorage(options: { throwOnSet?: boolean; throwOnGet?: boolean } = {}) {
  const data = new Map<string, string>();
  return {
    data,
    getItem(k: string) {
      if (options.throwOnGet) throw new Error("blocked");
      return data.get(k) ?? null;
    },
    setItem(k: string, v: string) {
      if (options.throwOnSet) throw new Error("quota");
      data.set(k, v);
    },
  };
}

describe("localStorage adapter", () => {
  it("returns null when nothing is saved", () => {
    expect(createLocalStorageAdapter(fakeStorage(), "k").load()).toBe(null);
  });
  it("saves and loads under the given key", () => {
    const fake = fakeStorage();
    const a = createLocalStorageAdapter(fake, "game");
    expect(a.save("hello")).toBe(true);
    expect(a.load()).toBe("hello");
    expect(fake.data.get("game")).toBe("hello");
  });
  it("keeps backups under a separate key so the main save is untouched", () => {
    const fake = fakeStorage();
    const a = createLocalStorageAdapter(fake, "game");
    a.save("main");
    expect(a.saveBackup("old")).toBe(true);
    expect(fake.data.get("game.backup")).toBe("old");
    expect(a.load()).toBe("main");
  });
  it("reports failures instead of throwing", () => {
    const a = createLocalStorageAdapter(fakeStorage({ throwOnSet: true }), "k");
    expect(a.save("x")).toBe(false);
    expect(a.saveBackup("x")).toBe(false);
    expect(createLocalStorageAdapter(fakeStorage({ throwOnGet: true }), "k").load()).toBe(null);
  });
});

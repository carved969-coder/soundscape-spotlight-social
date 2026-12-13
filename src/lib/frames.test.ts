import { describe, expect, it } from "vitest";
import { appFontFamily } from "./frames";

describe("App-wide profile font", () => {
  it("resolves the selected font for the whole app", () => {
    expect(appFontFamily("mono")).toBe("'Space Mono', monospace");
    expect(appFontFamily("pacifico")).toBe("'Pacifico', cursive");
  });

  it("restores a concrete default instead of inheriting the previous font", () => {
    expect(appFontFamily("default")).toBe("'Inter Tight', system-ui, sans-serif");
  });

  it("falls back safely for an unknown saved font", () => {
    expect(appFontFamily("unknown")).toBe("'Inter Tight', system-ui, sans-serif");
  });
});
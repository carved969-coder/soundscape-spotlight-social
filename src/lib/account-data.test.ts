import { describe, expect, it } from "vitest";
import { assertAccountOwner, mayImportGuest } from "./account-data";

describe("Private account data", () => {
  it("rejects saving to another account", () => {
    expect(() => assertAccountOwner("account-b", "account-a")).toThrow();
    expect(() => assertAccountOwner("account-a", "account-a")).not.toThrow();
  });
  it("does not import one account's device data into another", () => {
    expect(mayImportGuest("account-a", "account-b")).toBe(false);
    expect(mayImportGuest(null, "account-a")).toBe(true);
  });
});
import { describe, expect, it } from "vitest";
import { currency, shortDate } from "./format";

describe("format helpers", () => {
  it("formats currency in USD", () => {
    expect(currency(45)).toBe("$45.00");
  });

  it("formats short dates in US locale", () => {
    expect(shortDate("2026-04-13T12:00:00.000Z")).toContain("2026");
  });
});

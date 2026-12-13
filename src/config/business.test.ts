import { describe, expect, it } from "vitest";
import { shownServiceTypes } from "@/config/business";

describe("shownServiceTypes", () => {
  it("is residential, recurring and move-out until commercial bidding is switched on", () => {
    expect(shownServiceTypes(false)).toEqual(["residential", "recurring", "move_out"]);
    expect(shownServiceTypes(true)).toEqual(["residential", "recurring", "move_out", "commercial"]);
  });
});

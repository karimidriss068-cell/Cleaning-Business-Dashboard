import { describe, expect, it } from "vitest";
import { tidyDollarsText } from "./money-input";

describe("tidyDollarsText", () => {
  it("pads to two decimals", () => {
    expect(tidyDollarsText("85.5")).toBe("85.50");
    expect(tidyDollarsText("85")).toBe("85.00");
    expect(tidyDollarsText("0.29")).toBe("0.29");
  });
  it("drops the dollar sign and thousands commas", () => {
    expect(tidyDollarsText("$1,200")).toBe("1200.00");
    expect(tidyDollarsText(" $ 12,345.6 ")).toBe("12345.60");
  });
  it("keeps negatives", () => {
    expect(tidyDollarsText("-3.1")).toBe("-3.10");
  });
  it("leaves anything that is not an amount as typed", () => {
    expect(tidyDollarsText("abc")).toBe("abc");
    expect(tidyDollarsText("1.234")).toBe("1.234");
    expect(tidyDollarsText("")).toBe("");
  });
});

import { describe, expect, it } from "vitest";
import { navFor } from "@/config/navigation";

describe("navigation and the commercial switch", () => {
  it("hides Projects while commercial bidding is off, for everyone", () => {
    for (const role of ["owner", "admin", "staff"] as const) expect(navFor(role).some((i) => i.href === "/projects")).toBe(false);
  });
  it("shows Projects to the owner and admin once it is on, never to staff", () => {
    expect(navFor("owner", true).some((i) => i.href === "/projects")).toBe(true);
    expect(navFor("admin", true).some((i) => i.href === "/projects")).toBe(true);
    expect(navFor("staff", true).some((i) => i.href === "/projects")).toBe(false);
  });
  it("leaves the rest of the menu the same either way", () => {
    const off = navFor("owner").map((i) => i.href);
    const on = navFor("owner", true).map((i) => i.href).filter((h) => h !== "/projects");
    expect(on).toEqual(off);
  });
  it("gives cleaners their own menu regardless", () => {
    expect(navFor("subcontractor", true).map((i) => i.href)).toEqual(["/my-jobs", "/settings"]);
  });
});

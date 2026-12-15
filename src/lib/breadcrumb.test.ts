import { describe, expect, it } from "vitest";
import { breadcrumbFor } from "@/lib/breadcrumb";

describe("breadcrumbFor", () => {
  it("is empty on the home screens", () => {
    expect(breadcrumbFor("/command-center")).toEqual([]);
    expect(breadcrumbFor("/my-jobs")).toEqual([]);
    expect(breadcrumbFor("/")).toEqual([]);
  });
  it("shows Home and the section, the section not linked when you are on it", () => {
    expect(breadcrumbFor("/leads")).toEqual([{ label: "Home", href: "/command-center" }, { label: "Pipeline" }]);
    expect(breadcrumbFor("/invoices")).toEqual([{ label: "Home", href: "/command-center" }, { label: "Invoices" }]);
  });
  it("names a record page Details and links back to its section", () => {
    expect(breadcrumbFor("/invoices/3f2a5c1e-1b2c-4d3e-8f90-123456789abc")).toEqual([
      { label: "Home", href: "/command-center" }, { label: "Invoices", href: "/invoices" }, { label: "Details" },
    ]);
  });
  it("does not link a section that has no page of its own", () => {
    expect(breadcrumbFor("/bids/new")).toEqual([{ label: "Home", href: "/command-center" }, { label: "Bids" }, { label: "New" }]);
  });
  it("names settings sub-pages", () => {
    expect(breadcrumbFor("/settings/home-pricing").map((c) => c.label)).toEqual(["Home", "Settings", "Home cleaning prices"]);
    expect(breadcrumbFor("/settings/ai-usage").map((c) => c.label)).toEqual(["Home", "Settings", "AI usage"]);
    expect(breadcrumbFor("/growth/settings").map((c) => c.label)).toEqual(["Home", "Growth", "Settings"]);
  });
  it("sends a cleaner Home to their own jobs", () => {
    expect(breadcrumbFor("/my-jobs/pay")[0]).toEqual({ label: "Home", href: "/my-jobs" });
  });
});

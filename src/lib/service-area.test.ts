import { describe, expect, it } from "vitest";
import { areaStatus, hasServiceArea, parseCityList, parseZipList } from "@/lib/service-area";

describe("parseZipList", () => {
  it("splits on commas, spaces and new lines, dedupes and sorts", () => {
    expect(parseZipList("90210, 10001\n10001  60601;02108")).toEqual({ zips: ["02108", "10001", "60601", "90210"], invalid: [] });
  });
  it("reports entries that aren't a 5-digit zip", () => {
    expect(parseZipList("10001 1000 abcde 10001-1234")).toEqual({ zips: ["10001"], invalid: ["1000", "abcde", "10001-1234"] });
  });
  it("is empty for empty text", () => expect(parseZipList("  \n ")).toEqual({ zips: [], invalid: [] }));
});

describe("parseCityList", () => {
  it("keeps one spelling per city, ignoring case and extra spaces", () => {
    expect(parseCityList("Springfield,  springfield\nShelbyville ,  Capital   City")).toEqual(["Capital City", "Shelbyville", "Springfield"]);
  });
});

describe("areaStatus", () => {
  const area = { zips: ["10001"], cities: ["Springfield"] };
  it("is unset until an area exists, and then turns nobody away on its own", () => {
    expect(hasServiceArea({ zips: [], cities: [] })).toBe(false);
    expect(areaStatus({ zips: [], cities: [] }, { zip: "10001" })).toBe("unset");
  });
  it("matches a zip (ignoring a +4) or a city, otherwise outside", () => {
    expect(areaStatus(area, { zip: "10001-4455" })).toBe("inside");
    expect(areaStatus(area, { city: " springfield " })).toBe("inside");
    expect(areaStatus(area, { zip: "99999", city: "Elsewhere" })).toBe("outside");
    expect(areaStatus(area, {})).toBe("outside");
  });
});

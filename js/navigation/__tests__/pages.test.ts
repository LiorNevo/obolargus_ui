import { PAGES } from "../pages";

describe("page registry", () => {
  it("keeps paths unique and absolute", () => {
    const paths = PAGES.map((page) => page.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const page of PAGES) {
      expect(page.path.startsWith("/")).toBe(true);
      expect(page.id.length).toBeGreaterThan(0);
      expect(page.label.length).toBeGreaterThan(0);
      expect(page.element).toBeDefined();
    }
  });

  it("declares visibility and availability for every page", () => {
    for (const page of PAGES) {
      expect(["available", "planned", "not_yet_available"]).toContain(
        page.availability,
      );
      expect(["restricted", "public", "development"]).toContain(page.visibility);
      expect(typeof page.showInNavigation).toBe("boolean");
    }
  });

  it("keeps developer routes out of user navigation", () => {
    const hidden = PAGES.filter((page) => !page.showInNavigation);
    expect(hidden.map((page) => page.path)).toEqual(
      expect.arrayContaining([
        "/automation/flows",
        "/automation/flows/:flowId",
        "/automation/runs/:runId",
        "/__components",
      ]),
    );
  });
});

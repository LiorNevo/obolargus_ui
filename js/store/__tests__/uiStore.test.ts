import { useUIStore } from "../uiStore";

describe("uiStore", () => {
  it("holds the application title", () => {
    expect(useUIStore.getState().title).toBe("Obolargus");
  });
});

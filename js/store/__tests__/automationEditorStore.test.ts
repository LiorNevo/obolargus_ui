jest.mock("lx_client/js/components/Table/store/tableStore", () => ({
  createIndexedDBStorage: () => ({
    getItem: async () => null,
    setItem: async () => undefined,
    removeItem: async () => undefined,
  }),
}));

import { useAutomationEditorStore } from "../automationEditorStore";

describe("automationEditorStore", () => {
  beforeEach(() => {
    useAutomationEditorStore.getState().reset();
  });

  it("tracks selection, search, debug, and save state", () => {
    const store = useAutomationEditorStore.getState();
    store.setSelection(["node-b", "node-a"]);
    store.setPaletteSearch("inject");
    store.setDebugFilter("error");
    store.setDebugPaused(true);
    store.setDirty(true);
    store.setLastSavedRevision(7);

    const state = useAutomationEditorStore.getState();
    expect(state.selectedNodeIds).toEqual(["node-b", "node-a"]);
    expect(state.selectedNodeId).toBe("node-b");
    expect(state.paletteSearch).toBe("inject");
    expect(state.debugFilter).toBe("error");
    expect(state.debugPaused).toBe(true);
    expect(state.dirty).toBe(true);
    expect(state.lastSavedRevision).toBe(7);
  });

  it("clears selection when given an empty list and resets", () => {
    const store = useAutomationEditorStore.getState();
    store.setSelection(["node-a"]);
    store.setSelection([]);
    expect(useAutomationEditorStore.getState().selectedNodeId).toBeNull();

    store.setDirty(true);
    store.reset();
    const state = useAutomationEditorStore.getState();
    expect(state.selectedNodeIds).toEqual([]);
    expect(state.dirty).toBe(false);
    expect(state.lastSavedRevision).toBeNull();
  });
});

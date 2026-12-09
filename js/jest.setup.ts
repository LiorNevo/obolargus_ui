import "whatwg-fetch";
import "@testing-library/jest-dom";
import { act } from "@testing-library/react";
import { notifyManager } from "@tanstack/react-query";
import { toHaveNoViolations } from "jest-axe";
import { TextDecoder, TextEncoder } from "node:util";

jest.mock("tslog", () => ({
  Logger: jest.fn().mockImplementation(() => ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
    trace: jest.fn(),
    silly: jest.fn(),
  })),
}));

expect.extend(toHaveNoViolations);

// lx_client's table store probes for IndexedDB and falls back to an in-memory
// implementation when it is unavailable. jsdom does not implement IndexedDB, so
// that fallback is the expected path in tests; silence its notice to keep the
// coverage output clean (mirrors lx_client's own jest.setup.js).
const originalWarn = console.warn;
console.warn = (...args: unknown[]) => {
  const message = typeof args[0] === "string" ? args[0] : "";
  if (message.includes("[lx-client-table] IndexedDB unavailable") || message.includes("[lx-client-storage] IndexedDB unavailable")) return;
  originalWarn.apply(console, args);
};

// React Router's data-router runtime relies on the Web Encoding API, which the
// Jest 29 jsdom environment does not provide. `whatwg-fetch` above supplies
// Request/Response/Headers/fetch for the same environment.
if (typeof globalThis.TextEncoder === "undefined") {
  Object.assign(globalThis, { TextEncoder, TextDecoder });
}

// --- Network guard ---------------------------------------------------------
// Relative API reads (`/obolargus/api/...`) resolve to 127.0.0.1:80 in jsdom,
// so any unmocked read makes whatwg-fetch attempt a real XHR and logs
// `ECONNREFUSED` noise even though the test passes. Reject like an offline
// browser instead, without touching the network. Transport tests still install
// their own response with `jest.spyOn(globalThis, "fetch")`; `restoreAllMocks`
// puts this plain function back.
async function unreachableFetch(): Promise<Response> {
  throw new TypeError("Failed to fetch");
}
globalThis.fetch = unreachableFetch as typeof fetch;

export {};

// --- Dashboard test environment -------------------------------------------
if (typeof globalThis.BroadcastChannel === "undefined") {
  class TestBroadcastChannel {
    static channels = new Map<string, Set<TestBroadcastChannel>>();
    onmessage: ((event: { data: unknown }) => void) | null = null;
    private closed = false;
    constructor(public name: string) {
      const channels = TestBroadcastChannel.channels.get(name) ?? new Set();
      channels.add(this);
      TestBroadcastChannel.channels.set(name, channels);
    }
    postMessage(data: unknown): void {
      if (this.closed) return;
      for (const channel of TestBroadcastChannel.channels.get(this.name) ?? []) {
        if (channel === this || channel.closed) continue;
        channel.onmessage?.({ data });
      }
    }
    close(): void {
      this.closed = true;
      TestBroadcastChannel.channels.get(this.name)?.delete(this);
    }
  }
  (globalThis as unknown as { BroadcastChannel: unknown }).BroadcastChannel =
    TestBroadcastChannel;
}

if (typeof globalThis.requestAnimationFrame === "undefined") {
  (globalThis as unknown as { requestAnimationFrame: unknown }).requestAnimationFrame = (
    callback: (time: number) => void,
  ) => setTimeout(() => callback(Date.now()), 0);
  (globalThis as unknown as { cancelAnimationFrame: unknown }).cancelAnimationFrame = (
    handle: ReturnType<typeof setTimeout>,
  ) => clearTimeout(handle);
}

if (typeof window !== "undefined" && typeof window.matchMedia !== "function") {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;
}

// The Morpheus chat provider starts an async status/conversation sync on
// mount. Flush those updates while React's act environment is still on and
// before Testing Library's automatic cleanup unmounts the tree, otherwise
// React reports "not wrapped in act(...)" after the test body returns.
// Capture the real timer because some suites install Jest fake timers.
const realSetTimeout = globalThis.setTimeout;
afterEach(async () => {
  await act(async () => {
    await new Promise((resolve) => realSetTimeout(resolve, 0));
  });
});

// TanStack Query batches subscriber notifications with setTimeout(0), so a
// resolving query can re-render a component between two awaits, outside act.
// TanStack documents setNotifyFunction as the hook for exactly this case.
notifyManager.setNotifyFunction((callback) => {
  act(callback);
});

// CodeMirror measures text with Range#getClientRects, which jsdom does not
// implement; an empty list collapses the measurement instead of throwing.
if (!Range.prototype.getClientRects) {
  Range.prototype.getClientRects = (() =>
    ({ length: 0, item: () => null }) as unknown as DOMRectList) as typeof Range.prototype.getClientRects;
}

// Download helpers create an anchor and click it. jsdom has no navigation, so
// its default action only logs "Not implemented: navigation". Cancel it for
// download links; real browsers still save the file.
document.addEventListener(
  "click",
  (event) => {
    const target = event.target as Element | null;
    if (target?.closest?.("a[download]")) event.preventDefault();
  },
  true,
);

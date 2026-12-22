/**
 * Public API surface for the UI.
 *
 * Feature modules are namespaced to avoid collisions between the many
 * request/response types they export. New callers should import through this
 * barrel; deep imports remain supported while the existing call sites migrate.
 */
export * as automation from "./automation";
export * as bxWealth from "./bxWealth";
export * as calendar from "./calendar";
export * as chart from "./chart";
export * as client from "./client";
export * as config from "./config";
export * as dashboard from "./dashboard";
export * as dataLoad from "./dataLoad";
export * as http from "./http";
export * as imports from "./imports";
export * as portfolios from "./portfolios";
export * as semanticLayer from "./semanticLayer";
export * as sse from "./sse";

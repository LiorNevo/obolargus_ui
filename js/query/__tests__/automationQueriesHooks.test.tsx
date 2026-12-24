import { renderHook, waitFor } from "@testing-library/react";
import {
  useAuditQuery,
  useContextQuery,
  useFlowQuery,
  useFlowsQuery,
  useNodeTypesQuery,
  useRunLogsQuery,
  useRunMessagesQuery,
  useRunQuery,
  useRunsQuery,
  useTemplatesQuery,
  useTriggersQuery,
  useVersionsQuery,
} from "../automationQueries";
import * as api from "../../api/automation";
import { createQueryWrapper } from "../testUtils";

jest.mock("../../api/automation", () => ({
  fetchAudit: jest.fn().mockResolvedValue({ items: [] }),
  fetchContext: jest.fn().mockResolvedValue({ flow: {}, global: {} }),
  fetchFlow: jest.fn().mockResolvedValue({ id: "f1" }),
  fetchFlows: jest.fn().mockResolvedValue({ items: [], total: 0 }),
  fetchNodeTypes: jest.fn().mockResolvedValue({ items: [] }),
  fetchRun: jest.fn().mockResolvedValue({ id: "r1" }),
  fetchRunLogs: jest.fn().mockResolvedValue({ items: [] }),
  fetchRunMessages: jest.fn().mockResolvedValue({ items: [] }),
  fetchRuns: jest.fn().mockResolvedValue({ items: [], total: 0 }),
  fetchTemplate: jest.fn().mockResolvedValue({ id: "t1" }),
  fetchTemplates: jest.fn().mockResolvedValue({ items: [] }),
  fetchTriggers: jest.fn().mockResolvedValue({ items: [] }),
  fetchVersion: jest.fn().mockResolvedValue({ version_number: 2 }),
  fetchVersions: jest.fn().mockResolvedValue({ items: [] }),
}));

describe("automation query hooks", () => {
  it("subscribe to and resolve every automation read", async () => {
    const { result } = renderHook(
      () => ({
        nodeTypes: useNodeTypesQuery(),
        templates: useTemplatesQuery(),
        flows: useFlowsQuery({ limit: 10, offset: 0 }),
        flow: useFlowQuery("f1"),
        versions: useVersionsQuery("f1"),
        audit: useAuditQuery("f1"),
        context: useContextQuery("f1"),
        triggers: useTriggersQuery("f1"),
        runs: useRunsQuery({ limit: 10, offset: 0 }),
        run: useRunQuery("r1"),
        runMessages: useRunMessagesQuery("r1"),
        runLogs: useRunLogsQuery("r1"),
      }),
      { wrapper: createQueryWrapper() },
    );

    await waitFor(() => {
      expect(result.current.nodeTypes.isSuccess).toBe(true);
      expect(result.current.templates.isSuccess).toBe(true);
      expect(result.current.flows.isSuccess).toBe(true);
      expect(result.current.flow.isSuccess).toBe(true);
      expect(result.current.versions.isSuccess).toBe(true);
      expect(result.current.audit.isSuccess).toBe(true);
      expect(result.current.context.isSuccess).toBe(true);
      expect(result.current.triggers.isSuccess).toBe(true);
      expect(result.current.runs.isSuccess).toBe(true);
      expect(result.current.run.isSuccess).toBe(true);
      expect(result.current.runMessages.isSuccess).toBe(true);
      expect(result.current.runLogs.isSuccess).toBe(true);
    });
    expect(api.fetchNodeTypes).toHaveBeenCalledTimes(1);
    expect(api.fetchRunMessages).toHaveBeenCalledWith("r1", {});
  });
});

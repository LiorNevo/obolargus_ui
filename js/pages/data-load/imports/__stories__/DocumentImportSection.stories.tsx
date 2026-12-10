import type { Meta, StoryObj } from "@storybook/react";
import type { ComponentType } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "../../../../query/client";
import { queryKeys } from "../../../../query/keys";
import type { ImportList, ImportPreview, ImportSession } from "../../../../types/imports";
import {
  adapterFixture,
  previewFixture,
  sessionFixture,
} from "../__fixtures__/imports";
import { DocumentImportSection } from "../DocumentImportSection";

function storyClient(
  session: ImportSession,
  preview: ImportPreview | null,
  failFetch = false,
) {
  const client = createQueryClient({ retry: false, staleTime: Infinity });
  client.setQueryData(queryKeys.imports.adapters(), {
    items: [adapterFixture],
    total: 1,
    limit: 50,
    offset: 0,
  } satisfies ImportList<(typeof adapterFixture)>);
  if (!failFetch) {
    client.setQueryData(queryKeys.imports.sessions(), {
      items: [session],
      total: 1,
      limit: 50,
      offset: 0,
    } satisfies ImportList<ImportSession>);
    if (preview) {
      client.setQueryData(queryKeys.imports.preview(session.id), preview);
    }
  }
  return client;
}

function withFixtures(
  session: ImportSession,
  preview: ImportPreview | null = null,
  failFetch = false,
) {
  return (Story: ComponentType) => {
    const client = storyClient(session, preview, failFetch);
    return (
      <QueryClientProvider client={client}>
        <Story />
      </QueryClientProvider>
    );
  };
}

function session(status: string, phase: string): ImportSession {
  return { ...sessionFixture, status, phase };
}

function preview(
  status: string,
  files = previewFixture.files,
  exceptions = previewFixture.exceptions,
  canCommit = previewFixture.can_commit,
): ImportPreview {
  return {
    ...previewFixture,
    session: session(status, "review"),
    files,
    exceptions,
    can_commit: canCommit,
  };
}

function clickReview(canvasElement: HTMLElement) {
  const button = Array.from(canvasElement.querySelectorAll("button")).find(
    (candidate) => candidate.textContent === "Review",
  );
  button?.click();
}

const meta = {
  title: "Pages/Data Load/Document import",
  component: DocumentImportSection,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof DocumentImportSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Empty upload and history state. */
export const Empty: Story = {
  decorators: [withFixtures(session("created", "upload"), null)],
};

/** Files uploaded and waiting for adapter detection. */
export const Uploaded: Story = {
  decorators: [withFixtures(session("created", "detect"))],
};

/** Adapter detection is running. */
export const Detected: Story = {
  decorators: [withFixtures(session("parsing", "detect"))],
};

/** Extraction and parsing are running. */
export const Parsing: Story = {
  decorators: [withFixtures(session("parsing", "parse"))],
};

/** Staged records are ready for review. */
export const Review: Story = {
  decorators: [withFixtures(session("review", "review"), preview("review"))],
  play: ({ canvasElement }: { canvasElement: HTMLElement }) =>
    clickReview(canvasElement),
};

/** A duplicate upload is shown without creating a second record. */
export const Duplicate: Story = {
  decorators: [
    withFixtures(
      session("review", "review"),
      preview(
        "review",
        [{ ...previewFixture.files[0], status: "duplicate", reason: null, duplicate_of: "file-0", blocked_by_display_filename: "schwab.csv", blocked_by_session_id: "session-0", blocked_by_session_status: "complete", blocked_by_created_at: "2026-11-01T00:00:00Z" }],
        [
          {
            id: "exception-duplicate",
            file_id: "file-1",
            document_id: null,
            record_id: null,
            kind: "duplicate",
            severity: "warning",
            message: "This file was already committed by an earlier import.",
            status: "open",
          },
        ],
        false,
      ),
    ),
  ],
  play: ({ canvasElement }: { canvasElement: HTMLElement }) =>
    clickReview(canvasElement),
};

/** Some files failed while staged records remain reviewable. */
export const Partial: Story = {
  decorators: [
    withFixtures(
      session("partial", "review"),
      preview(
        "partial",
        previewFixture.files,
        [
          {
            id: "exception-partial",
            file_id: "file-1",
            document_id: null,
            record_id: null,
            kind: "parse_error",
            severity: "warning",
            message: "One row could not be parsed and was skipped.",
            status: "open",
          },
        ],
      ),
    ),
  ],
  play: ({ canvasElement }: { canvasElement: HTMLElement }) =>
    clickReview(canvasElement),
};

/** A blocking exception disables commit until it is resolved. */
export const Blocking: Story = {
  decorators: [
    withFixtures(
      session("review", "review"),
      preview(
        "review",
        previewFixture.files,
        [
          {
            id: "exception-blocking",
            file_id: "file-1",
            document_id: null,
            record_id: null,
            kind: "parse_error",
            severity: "blocking",
            message: "A required account column is missing.",
            status: "open",
          },
        ],
        false,
      ),
    ),
  ],
  play: ({ canvasElement }: { canvasElement: HTMLElement }) =>
    clickReview(canvasElement),
};

/** The import committed and the history row is complete. */
export const Committed: Story = {
  decorators: [
    withFixtures(
      session("complete", "report"),
      preview("complete", previewFixture.files, [], false),
    ),
  ],
  play: ({ canvasElement }: { canvasElement: HTMLElement }) =>
    clickReview(canvasElement),
};

/** The history request failed. */
export const Error: Story = {
  decorators: [
    withFixtures(session("created", "upload"), null, true),
    (Story: ComponentType) => {
      const original = globalThis.fetch;
      globalThis.fetch = () => Promise.reject(new Error("import history unavailable"));
      window.setTimeout(() => {
        globalThis.fetch = original;
      }, 30_000);
      return <Story />;
    },
  ],
};

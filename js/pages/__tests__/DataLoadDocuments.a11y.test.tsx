import { screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { DocumentImportSection } from "../data-load/imports/DocumentImportSection";
import { renderWithQueryClient } from "../../query/testUtils";
import * as api from "../../api/imports";
import { adapterFixture } from "../data-load/imports/__fixtures__/imports";

jest.mock("../../api/imports");

const mocked = api as jest.Mocked<typeof api>;

beforeEach(() => {
  mocked.fetchImportAdapters.mockResolvedValue({ items: [adapterFixture], total: 1, limit: 50, offset: 0 });
  mocked.fetchImportSessions.mockResolvedValue({ items: [], total: 0, limit: 50, offset: 0 });
});

it("has no accessibility violations", async () => {
  const { container } = renderWithQueryClient(<DocumentImportSection />);
  await screen.findByText("Document import");
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});

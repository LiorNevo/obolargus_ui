import { render, waitFor } from "@testing-library/react";
import MorpheusPage from "../MorpheusPage";

jest.mock("lx_client/js/components/MorpheusChat", () => ({
  MorpheusChat: ({ variant }: { variant: string }) => (
    <div role="main" data-variant={variant} />
  ),
}));
jest.mock("lx_client/js/navigation/usePageTitle", () => ({
  usePageTitle: jest.fn(),
}));

describe("MorpheusPage", () => {
  it("renders the full-page Morpheus chat variant", async () => {
    render(<MorpheusPage />);
    await waitFor(() =>
      expect(document.querySelector('[data-variant="page"]')).toBeInTheDocument(),
    );
  });
});

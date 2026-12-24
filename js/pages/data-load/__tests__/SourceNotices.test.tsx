import React from "react";
import { render, screen } from "@testing-library/react";
import { SourceNotices } from "../SourceNotices";

describe("SourceNotices", () => {
  it("renders safe skip notices", () => {
    render(
      <SourceNotices
        notices={[
          {
            source_id: "charles_schwab",
            display_name: "Charles Schwab",
            code: "reconnect_required",
            message: "Reconnect required",
          },
        ]}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Charles Schwab: Reconnect required");
  });

  it("renders nothing when empty", () => {
    const { container } = render(<SourceNotices notices={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

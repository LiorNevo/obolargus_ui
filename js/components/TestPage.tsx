import React from "react";
import { Button } from "lx_client/js/components/Button";

/** Developer-only placeholder page. */
export const TestPage: React.FC = () => {
  return (
    <div style={{ padding: "1rem" }}>
      <h1>Test Page</h1>
      <Button type="button" onClick={() => console.log("Clicked")}>
        Click Me
      </Button>
    </div>
  );
};

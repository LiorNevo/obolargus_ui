import { act, render, screen } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { NavigationEntry } from "lx_client/js/navigation/types";
import { createQueryClient } from "../../query/client";
import { AppLayout } from "../AppLayout";

const navigation: NavigationEntry[] = [
  { id: "dashboard", path: "/", label: "Dashboard", availability: "available" },
  {
    id: "data-load",
    path: "/data-load",
    label: "Data Load",
    availability: "available",
  },
  {
    id: "semantic-layer",
    path: "/semantic-layer",
    label: "Semantic Layer",
    availability: "available",
  },
  {
    id: "calendars",
    path: "/calendars",
    label: "Calendars",
    availability: "available",
  },
  {
    id: "automation",
    path: "/automation",
    label: "Automation",
    availability: "available",
  },
  {
    id: "automation-runs",
    path: "/automation/runs",
    label: "Automation runs",
    availability: "available",
  },
  {
    id: "morpheus",
    path: "/morpheus",
    label: "Morpheus",
    availability: "available",
  },
  {
    id: "documents",
    path: "/documents",
    label: "Documents & Tax",
    availability: "available",
  },
];

describe("AppLayout navigation groups", () => {
  it("groups data and automation destinations and keeps direct links", async () => {
    render(
      <QueryClientProvider client={createQueryClient({ retry: false })}>
        <MemoryRouter initialEntries={["/data-load"]}>
          <Routes>
            <Route element={<AppLayout navigation={navigation} />}>
              <Route path="/data-load" element={<h1>Page</h1>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    // Flush the Morpheus provider's mount-time status sync before asserting.
    await act(async () => {});

    expect(screen.getByRole("button", { name: /Data/ })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Automation/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Morpheus" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Portfolios" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Documents & Tax" })).toBeInTheDocument();
  });
});

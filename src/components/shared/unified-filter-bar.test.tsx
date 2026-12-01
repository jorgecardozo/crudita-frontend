// @vitest-environment happy-dom

// Libraries
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Libs
import {
  clearFilterPreferences,
  getFilterPreference,
  setFilterPreference,
} from "@/lib/filter-state";

// Components
import type { FilterField } from "./unified-filter-bar";
import { UnifiedFilterBar } from "./unified-filter-bar";

const push = vi.fn();
let currentSearch = "";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/officers",
  useSearchParams: () => new URLSearchParams(currentSearch),
}));

const filters: FilterField[] = [
  {
    key: "status",
    label: "Estado",
    type: "select",
    options: [
      { label: "Todos", value: "ALL" },
      { label: "Activo", value: "ACTIVE" },
      { label: "Inactivo", value: "INACTIVE" },
    ],
    defaultValue: "ALL",
  },
];

beforeEach(() => {
  push.mockReset();
  currentSearch = "";
  clearFilterPreferences();
});

afterEach(cleanup);

describe("UnifiedFilterBar status persistence", () => {
  it("restores the remembered select value into the URL after navigation", async () => {
    setFilterPreference("status", "ACTIVE");

    render(<UnifiedFilterBar filters={filters} />);

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith("/officers?status=ACTIVE", {
        scroll: false,
      });
    });
  });

  it("does not push anything when there is no remembered value", async () => {
    render(<UnifiedFilterBar filters={filters} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /filtros/i })).toBeTruthy();
    });
    expect(push).not.toHaveBeenCalled();
  });

  it("does not override an explicit URL param with the remembered value", async () => {
    setFilterPreference("status", "INACTIVE");
    currentSearch = "status=ACTIVE";

    render(<UnifiedFilterBar filters={filters} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /filtros/i })).toBeTruthy();
    });
    expect(push).not.toHaveBeenCalled();
  });

  it("opens the Filtros popover and shows the Estado group and its options", async () => {
    render(<UnifiedFilterBar filters={filters} />);

    await userEvent.click(screen.getByRole("button", { name: /filtros/i }));

    expect(await screen.findByText("Estado")).toBeTruthy();
    expect(screen.getByText("Activo")).toBeTruthy();
    expect(screen.getByText("Inactivo")).toBeTruthy();
  });

  it("clears the remembered value from the Filtros popover's own Limpiar filtros", async () => {
    setFilterPreference("status", "ACTIVE");
    currentSearch = "status=ACTIVE";

    render(<UnifiedFilterBar filters={filters} />);

    await userEvent.click(screen.getByRole("button", { name: /filtros/i }));
    await userEvent.click(
      await screen.findByRole("button", { name: /limpiar filtros/i }),
    );

    expect(getFilterPreference("status")).toBeUndefined();
    expect(push).toHaveBeenCalledWith("/officers", { scroll: false });
  });
});

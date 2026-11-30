// @vitest-environment happy-dom

import type { ColumnDef } from "@tanstack/react-table";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DataTable } from "./data-table";

const push = vi.fn();
let currentSearch = "";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/officers",
  useSearchParams: () => new URLSearchParams(currentSearch),
}));

type Row = { name: string };

const columns: ColumnDef<Row>[] = [{ accessorKey: "name", header: "Nombre" }];

const makeData = (count: number): Row[] =>
  Array.from({ length: count }, (_, i) => ({ name: `Fila ${i + 1}` }));

beforeEach(() => {
  push.mockReset();
  currentSearch = "size=1";
});

afterEach(cleanup);

describe("DataTable URL pagination", () => {
  it("writes page+size to the URL when navigating to the next page", async () => {
    render(<DataTable columns={columns} data={makeData(2)} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Página siguiente" }),
    );

    expect(push).toHaveBeenCalledWith("/officers?size=1&page=1", {
      scroll: false,
    });
  });

  it("preserves unrelated query params when paginating", async () => {
    currentSearch = "query=acosta&size=1";
    render(<DataTable columns={columns} data={makeData(2)} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Página siguiente" }),
    );

    const url = String(push.mock.calls[0][0]);
    expect(url).toContain("/officers?");
    expect(url).toContain("query=acosta");
    expect(url).toContain("page=1");
    expect(url).toContain("size=1");
  });

  it("keeps the URL page when data changes after navigation (autoResetPageIndex off)", () => {
    // User is on page 2 (?page=1&size=1) and the server refetch returns a
    // fresh data array. react-table must not reset the page index back to 0.
    currentSearch = "page=1&size=1";
    const { rerender } = render(
      <DataTable columns={columns} data={makeData(2)} />,
    );

    rerender(<DataTable columns={columns} data={makeData(2)} />);

    const resetCall = push.mock.calls.find(
      ([url]) => String(url).includes("page=0") || String(url) === "?size=1",
    );
    expect(resetCall).toBeUndefined();
    expect(screen.getByText(/Página 2 de 2/)).toBeTruthy();
  });

  it("applies a typed page size on Enter and resets the page", async () => {
    currentSearch = "page=1";
    render(<DataTable columns={columns} data={makeData(30)} />);

    const input = screen.getByRole("spinbutton");
    await userEvent.clear(input);
    await userEvent.type(input, "5{Enter}");

    expect(push).toHaveBeenCalledWith("/officers?size=5", { scroll: false });
  });

  it("clamps the typed page size to the 1-200 range", async () => {
    currentSearch = "";
    render(<DataTable columns={columns} data={makeData(30)} />);

    const input = screen.getByRole("spinbutton");
    await userEvent.clear(input);
    await userEvent.type(input, "9999{Enter}");

    expect(push).toHaveBeenCalledWith("/officers?size=200", { scroll: false });
  });

  it("always shows the pagination bar even with a single page", () => {
    currentSearch = "";
    render(<DataTable columns={columns} data={makeData(2)} />);
    expect(screen.getByText(/Página 1 de 1/)).toBeTruthy();
  });

  it("uses custom pageParam/sizeParam so several tables coexist", async () => {
    currentSearch = "hist_size=1";
    render(
      <DataTable
        columns={columns}
        data={makeData(2)}
        pageParam="hist_page"
        sizeParam="hist_size"
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Página siguiente" }),
    );

    expect(push).toHaveBeenCalledWith("/officers?hist_size=1&hist_page=1", {
      scroll: false,
    });
  });

  it("renders the empty message when there are no rows", () => {
    currentSearch = "";
    render(<DataTable columns={columns} data={[]} emptyMessage="Sin datos." />);
    expect(screen.getByText("Sin datos.")).toBeTruthy();
  });
});

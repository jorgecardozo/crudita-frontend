// @vitest-environment happy-dom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DataTable } from "@/components/design-system/data-table/data-table";
import type { OfficerRow } from "@/lib/types";
import { getOfficerColumns } from "./columns";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/officers",
  useSearchParams: () => new URLSearchParams(""),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a className={className} href={href}>
      {children}
    </a>
  ),
}));

const officer: OfficerRow = {
  id: "29803026",
  cuitl: "20298030260",
  legajo: "12345",
  lastName: "Acosta",
  firstName: "Lucio",
  status: "CONFIRMADO",
  enabled: true,
  supervisorName: "Cardozo, Jorge",
  effectiveDate: "2024-01-09",
  currentSupervisorId: "30111222",
};

afterEach(cleanup);

describe("getOfficerColumns", () => {
  it("shows DNI, Cuitl and concatenated full name linking to the detail", () => {
    render(<DataTable columns={getOfficerColumns(vi.fn())} data={[officer]} />);

    expect(screen.getByText("29803026")).toBeTruthy();
    expect(screen.getByText("20298030260")).toBeTruthy();

    const link = screen.getByRole("link", { name: "Acosta, Lucio" });
    expect(link.getAttribute("href")).toBe("/officers/29803026");
    expect(link.className).toContain("text-lupita-blue");
  });

  it("calls onSupervisorClick with the row when the supervisor name is clicked", async () => {
    const onSupervisorClick = vi.fn();
    render(
      <DataTable
        columns={getOfficerColumns(onSupervisorClick)}
        data={[officer]}
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Cardozo, Jorge" }),
    );

    expect(onSupervisorClick).toHaveBeenCalledWith(officer);
  });

  it('shows "Asignar supervisor" when no supervisor is assigned', () => {
    const noSupervisor = { ...officer, supervisorName: "—" };
    render(
      <DataTable columns={getOfficerColumns(vi.fn())} data={[noSupervisor]} />,
    );

    expect(
      screen.getByRole("button", { name: "Asignar supervisor" }),
    ).toBeTruthy();
  });

  it("does not render an Acciones column", () => {
    render(<DataTable columns={getOfficerColumns(vi.fn())} data={[officer]} />);

    expect(screen.queryByText("Acciones")).toBeNull();
  });
});

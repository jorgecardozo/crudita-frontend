// @vitest-environment happy-dom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DataTable } from "@/components/ui/data-table/data-table";
import type { OfficerRow } from "@/lib/types";
import { officerColumns } from "./columns";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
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

vi.mock("sonner", () => ({ toast: { info: vi.fn() } }));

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
};

afterEach(cleanup);

describe("officerColumns", () => {
  it("shows DNI, Cuitl and concatenated full name linking to the detail", () => {
    render(<DataTable columns={officerColumns} data={[officer]} />);

    expect(screen.getByText("29803026")).toBeTruthy();
    expect(screen.getByText("20298030260")).toBeTruthy();

    const link = screen.getByRole("link", { name: "Acosta, Lucio" });
    expect(link.getAttribute("href")).toBe("/officers/29803026");
    expect(link.className).toContain("text-blue-600");
  });

  it('shows "Cambiar Supervisor" in the actions menu when a supervisor is assigned', async () => {
    render(<DataTable columns={officerColumns} data={[officer]} />);

    await userEvent.click(screen.getByRole("button", { name: /acciones/i }));

    expect(await screen.findByText("Cambiar Supervisor")).toBeTruthy();
  });

  it('shows "Asignar Supervisor" in the actions menu when no supervisor is assigned', async () => {
    render(
      <DataTable
        columns={officerColumns}
        data={[{ ...officer, supervisorName: "" }]}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: /acciones/i }));

    expect(await screen.findByText("Asignar Supervisor")).toBeTruthy();
  });
});

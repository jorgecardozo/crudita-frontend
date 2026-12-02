// @vitest-environment happy-dom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DataTable } from "@/components/design-system/data-table/data-table";
import type { SupervisorRow } from "@/lib/types";
import { supervisorColumns } from "./columns";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/supervisors",
  useSearchParams: () => new URLSearchParams(""),
}));

vi.mock("sonner", () => ({ toast: { info: vi.fn() } }));

const supervisor: SupervisorRow = {
  id: "30111222",
  cuitl: "20301112220",
  legajo: "777",
  lastName: "Pérez",
  firstName: "Ana",
  status: "CONFIRMADO",
  enabled: true,
  managerName: "Gómez, Raúl",
};

afterEach(cleanup);

describe("supervisorColumns", () => {
  it('shows "Cambiar Gerente" in the actions menu when a manager is assigned', async () => {
    render(<DataTable columns={supervisorColumns} data={[supervisor]} />);

    await userEvent.click(screen.getByRole("button", { name: /acciones/i }));

    expect(await screen.findByText("Cambiar Gerente")).toBeTruthy();
  });

  it('shows "Asignar Gerente" in the actions menu when no manager is assigned', async () => {
    render(
      <DataTable
        columns={supervisorColumns}
        data={[{ ...supervisor, managerName: "" }]}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: /acciones/i }));

    expect(await screen.findByText("Asignar Gerente")).toBeTruthy();
  });
});

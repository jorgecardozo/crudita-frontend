// @vitest-environment happy-dom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AssignManagerForm } from "./assign-manager-form";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

vi.mock("../actions", () => ({
  assignManagerToSupervisorAction: vi.fn(),
}));

const baseProps = {
  supervisorId: "30111222",
  supervisorName: "Pérez, Ana",
  supervisorLegajo: "777",
  currentManagerName: "Gómez, Raúl",
  currentManagerStartDate: "2024-02-01",
  managerOptions: [
    { label: "Gómez, Raúl", value: "30444555" },
    { label: "Luna, Marta", value: "30666777" },
  ],
};

afterEach(cleanup);

describe("AssignManagerForm", () => {
  it("preselects the currently assigned manager in the combobox", () => {
    render(<AssignManagerForm {...baseProps} currentManagerId="30444555" />);

    expect(screen.getByRole("button", { name: /Gómez, Raúl/i })).toBeTruthy();
  });

  it("shows the placeholder when there is no assigned manager", () => {
    render(<AssignManagerForm {...baseProps} currentManagerId={null} />);

    expect(
      screen.getByRole("button", { name: /Seleccionar gerente/i }),
    ).toBeTruthy();
  });
});

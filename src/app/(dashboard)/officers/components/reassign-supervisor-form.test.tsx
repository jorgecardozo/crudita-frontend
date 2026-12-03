// @vitest-environment happy-dom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReassignSupervisorForm } from "./reassign-supervisor-form";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

vi.mock("../actions", () => ({
  reassignSupervisorAction: vi.fn(),
}));

const baseProps = {
  officerId: "29803026",
  officerName: "Acosta, Lucio",
  officerLegajo: "12345",
  currentSupervisorName: "Pérez, Ana",
  currentSupervisorStartDate: "2024-01-09",
  supervisorOptions: [
    { label: "Pérez, Ana", value: "30111222" },
    { label: "Gómez, Raúl", value: "30444555" },
  ],
  onSuccess: vi.fn(),
  onCancel: vi.fn(),
};

afterEach(cleanup);

describe("ReassignSupervisorForm", () => {
  it("preselects the currently assigned supervisor in the combobox", () => {
    render(
      <ReassignSupervisorForm {...baseProps} currentSupervisorId="30111222" />,
    );

    expect(screen.getByRole("button", { name: /Pérez, Ana/i })).toBeTruthy();
  });

  it("shows the placeholder when there is no assigned supervisor", () => {
    render(
      <ReassignSupervisorForm {...baseProps} currentSupervisorId={null} />,
    );

    expect(
      screen.getByRole("button", { name: /Seleccionar supervisor/i }),
    ).toBeTruthy();
  });

  it("disables the submit button while the selection equals the current supervisor", () => {
    render(
      <ReassignSupervisorForm {...baseProps} currentSupervisorId="30111222" />,
    );

    const submit = screen
      .getAllByRole("button")
      .find((b) => b.textContent === "Cambiar");
    expect(submit?.hasAttribute("disabled")).toBe(true);
  });

  it("enables the submit button when a different supervisor is selected", async () => {
    const user = (await import("@testing-library/user-event")).default;
    render(
      <ReassignSupervisorForm {...baseProps} currentSupervisorId="30111222" />,
    );

    await user.click(screen.getByRole("button", { name: /Pérez, Ana/i }));
    await user.click(await screen.findByText("Gómez, Raúl"));

    const submit = screen
      .getAllByRole("button")
      .find((b) => b.textContent === "Cambiar");
    expect(submit?.hasAttribute("disabled")).toBe(false);
  });

  it("shows the placeholder when the assigned supervisor is not among the options", () => {
    render(
      <ReassignSupervisorForm {...baseProps} currentSupervisorId="99999999" />,
    );

    expect(
      screen.getByRole("button", { name: /Seleccionar supervisor/i }),
    ).toBeTruthy();
  });

  it("calls onCancel when Cancelar is clicked", async () => {
    const user = (await import("@testing-library/user-event")).default;
    const onCancel = vi.fn();
    render(
      <ReassignSupervisorForm
        {...baseProps}
        currentSupervisorId="30111222"
        onCancel={onCancel}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

// @vitest-environment happy-dom
//
// Verifies the UI "glue" that no lower-layer test covers: that the File
// picked via DocumentDropzone in create mode is the one that actually
// reaches createPointOfSaleAction when the form is submitted.
// actions.test.ts covers the action forwarding a file to the service, and
// pos.service.test.ts covers the service building the multipart request —
// neither exercises the form's own state wiring (file/setFile) that
// sits between them.

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createPointOfSaleAction } from "../actions";
import { PointOfSaleForm } from "./pos-form";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("../actions", () => ({
  createPointOfSaleAction: vi.fn(),
  updatePointOfSaleAction: vi.fn(),
  getLocalitiesForCombobox: vi.fn().mockResolvedValue({
    success: true,
    data: [{ label: "20 DE FEBRERO", value: "2" }],
  }),
  deleteDocumentAction: vi.fn(),
  uploadDocumentAction: vi.fn(),
}));

const mockedCreatePointOfSaleAction = createPointOfSaleAction as ReturnType<
  typeof vi.fn
>;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// All fields required by pointOfSaleFormSchema. type/vehicleKind/
// groupId/allianceId are seeded straight into the form's own local
// state from defaultValues (see pos-form.tsx's `useState(defaultValues
// ?.type ?? "")` pattern) even in "create" mode, and the native inputs use
// defaultValue — so passing a full defaultValues here is enough to
// satisfy validation without having to drive the Select/Combobox popovers.
const validDefaultValues = {
  code: "3526",
  type: "CONCESIONARIO" as const,
  cuit: "20201592810",
  businessName: "MORAN NORBERTO ESTEBAN Suc SALTA",
  groupId: "1",
  businessUnit: "Retail",
  vehicleKind: "AUTOS" as const,
  contactInformation: {
    provinceId: "1",
    localityId: "2",
    address: "BALCARCE 179",
    phone: "4123-4567",
    contactName: "Juan Pérez",
    contactEmail: "contacto@ejemplo.com",
    zipCode: "4400",
    areaCode: "011",
  },
};

function buildFile(): File {
  return new File([new Uint8Array(100)], "comprobante.pdf", {
    type: "application/pdf",
  });
}

describe("PointOfSaleForm — create mode file wiring", () => {
  it("forwards the picked file to createPointOfSaleAction on submit", async () => {
    mockedCreatePointOfSaleAction.mockResolvedValue({
      success: true,
      data: { id: 1 },
    });

    render(
      <PointOfSaleForm
        mode="create"
        groupOptions={[{ label: "Grupo A", value: "1" }]}
        allianceOptions={[]}
        defaultValues={validDefaultValues}
      />,
    );

    const file = buildFile();
    await userEvent.upload(
      screen.getByLabelText("Seleccionar documento"),
      file,
    );
    await userEvent.click(
      screen.getByRole("button", { name: /crear punto de venta/i }),
    );

    await waitFor(() => {
      expect(mockedCreatePointOfSaleAction).toHaveBeenCalledWith(
        expect.objectContaining({
          businessName: validDefaultValues.businessName,
        }),
        [file],
      );
    });
  });

  it("shows Zod errors without relying on native browser validation", async () => {
    render(
      <PointOfSaleForm mode="create" groupOptions={[]} allianceOptions={[]} />,
    );

    const codeInput = screen.getByRole("textbox", {
      name: /Código Prescriptor/,
    });
    expect(codeInput.getAttribute("required")).toBeNull();

    await userEvent.click(
      screen.getByRole("button", { name: /crear punto de venta/i }),
    );

    expect(
      await screen.findByText("El código de prescriptor es obligatorio"),
    ).toBeTruthy();
  });

  it("submits without a file when none was picked", async () => {
    mockedCreatePointOfSaleAction.mockResolvedValue({
      success: true,
      data: { id: 1 },
    });

    render(
      <PointOfSaleForm
        mode="create"
        groupOptions={[{ label: "Grupo A", value: "1" }]}
        allianceOptions={[]}
        defaultValues={validDefaultValues}
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: /crear punto de venta/i }),
    );

    await waitFor(() => {
      expect(mockedCreatePointOfSaleAction).toHaveBeenCalledWith(
        expect.objectContaining({
          businessName: validDefaultValues.businessName,
        }),
        [],
      );
    });
  });
});

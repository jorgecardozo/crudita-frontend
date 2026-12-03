// @vitest-environment happy-dom

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DocumentDto, PointOfSaleDto } from "@/lib/types";
import { deleteDocumentAction } from "../actions";
import { PointOfSaleActions } from "./columns";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
}));

const onAssignOfficerClick = vi.fn();

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/app/(dashboard)/points-of-sale/actions", () => ({
  togglePointOfSaleStatusAction: vi.fn(),
  uploadDocumentAction: vi.fn(),
  deleteDocumentAction: vi.fn(),
}));

const mockedDeleteDocumentAction = deleteDocumentAction as ReturnType<
  typeof vi.fn
>;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const existingDocument: DocumentDto = {
  id: 7,
  point_of_sale_id: 42,
  file_path: "docs/comprobante.pdf",
  created_at: "2026-01-15T00:00:00.000Z",
  created_by: "jdoe",
};

const pos: PointOfSaleDto = {
  id: 42,
  code: 3526,
  type: "CONCESIONARIO",
  cuit: "20201592810",
  active: true,
  documents: [],
  group: null,
  alliance: null,
  business_name: "MORAN NORBERTO ESTEBAN Suc SALTA",
  business_unit: "Retail",
  vehicle_kind: "AUTOS",
  is_mkp: false,
  is_vivere: false,
  is_kaizen: false,
  created_at: "2026-01-01T00:00:00.000Z",
  created_by: "system",
  updated_at: "2026-01-01T00:00:00.000Z",
  updated_by: "system",
  contact_information: {
    id: 1,
    province: { id: 1, name: "SALTA" },
    locality: { id: 2, name: "20 DE FEBRERO" },
    address: "BALCARCE 179",
    phone: "4123-4567",
    contact_name: "Juan Pérez",
    contact_email: "contacto@ejemplo.com",
    zip_code: "4400",
    area_code: "011",
  },
};

async function openMenu() {
  await userEvent.click(screen.getByRole("button", { name: /acciones/i }));
}

describe("PointOfSaleActions", () => {
  it("lists all row actions except Editar, including Cargar Documento", async () => {
    render(
      <PointOfSaleActions
        pos={pos}
        allowMultipleDocuments={false}
        onAssignOfficerClick={onAssignOfficerClick}
      />,
    );
    await openMenu();

    expect(screen.queryByText("Editar")).toBeNull();
    expect(screen.getByText("Asignar Oficial")).toBeTruthy();
    expect(screen.getByText("Cargar Documento")).toBeTruthy();
    expect(screen.getByText("Inhabilitar")).toBeTruthy();
  });

  it("calls onAssignOfficerClick with this row's pos when Asignar Oficial is clicked", async () => {
    render(
      <PointOfSaleActions
        pos={pos}
        allowMultipleDocuments={false}
        onAssignOfficerClick={onAssignOfficerClick}
      />,
    );
    await openMenu();
    await userEvent.click(screen.getByText("Asignar Oficial"));

    expect(onAssignOfficerClick).toHaveBeenCalledWith(pos);
  });

  it("opens the upload dialog when Cargar Documento is clicked", async () => {
    render(
      <PointOfSaleActions
        pos={pos}
        allowMultipleDocuments={false}
        onAssignOfficerClick={onAssignOfficerClick}
      />,
    );
    await openMenu();
    await userEvent.click(screen.getByText("Cargar Documento"));

    expect(screen.getByText("Cargar documento")).toBeTruthy();
  });

  it("opens the confirm dialog when Inhabilitar is clicked", async () => {
    render(
      <PointOfSaleActions
        pos={pos}
        allowMultipleDocuments={false}
        onAssignOfficerClick={onAssignOfficerClick}
      />,
    );
    await openMenu();
    await userEvent.click(screen.getByText("Inhabilitar"));

    expect(
      screen.getByText(/¿Está seguro que desea inhabilitar/i),
    ).toBeTruthy();
  });
});

describe("PointOfSaleActions — allowMultipleDocuments=false (one document per point of sale)", () => {
  const posWithDocument: PointOfSaleDto = {
    ...pos,
    documents: [existingDocument],
  };

  it("shows Eliminar Documento instead of Cargar Documento when one already exists", async () => {
    render(
      <PointOfSaleActions
        pos={posWithDocument}
        allowMultipleDocuments={false}
        onAssignOfficerClick={onAssignOfficerClick}
      />,
    );
    await openMenu();

    expect(screen.getByText("Eliminar Documento")).toBeTruthy();
    expect(screen.queryByText("Cargar Documento")).toBeNull();
  });

  it("shows the document's file name in the confirmation modal", async () => {
    render(
      <PointOfSaleActions
        pos={posWithDocument}
        allowMultipleDocuments={false}
        onAssignOfficerClick={onAssignOfficerClick}
      />,
    );
    await openMenu();
    await userEvent.click(screen.getByText("Eliminar Documento"));

    expect(screen.getByText(/comprobante\.pdf/)).toBeTruthy();
  });

  it("deletes the existing document after confirming", async () => {
    mockedDeleteDocumentAction.mockResolvedValue({
      success: true,
      data: undefined,
    });

    render(
      <PointOfSaleActions
        pos={posWithDocument}
        allowMultipleDocuments={false}
        onAssignOfficerClick={onAssignOfficerClick}
      />,
    );
    await openMenu();
    await userEvent.click(screen.getByText("Eliminar Documento"));

    const confirmButtons = screen.getAllByText("Eliminar");
    await userEvent.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => {
      expect(mockedDeleteDocumentAction).toHaveBeenCalledWith(7, 42);
    });
    expect(refresh).toHaveBeenCalled();
  });
});

describe("PointOfSaleActions — allowMultipleDocuments=true", () => {
  const posWithDocument: PointOfSaleDto = {
    ...pos,
    documents: [existingDocument],
  };

  it("always shows Cargar Documento, even when a document already exists", async () => {
    render(
      <PointOfSaleActions
        pos={posWithDocument}
        allowMultipleDocuments={true}
        onAssignOfficerClick={onAssignOfficerClick}
      />,
    );
    await openMenu();

    expect(screen.getByText("Cargar Documento")).toBeTruthy();
    expect(screen.queryByText("Eliminar Documento")).toBeNull();
  });

  it("opens the upload dialog (not a delete confirmation) when clicked", async () => {
    render(
      <PointOfSaleActions
        pos={posWithDocument}
        allowMultipleDocuments={true}
        onAssignOfficerClick={onAssignOfficerClick}
      />,
    );
    await openMenu();
    await userEvent.click(screen.getByText("Cargar Documento"));

    expect(screen.getByText("Cargar documento")).toBeTruthy();
  });
});

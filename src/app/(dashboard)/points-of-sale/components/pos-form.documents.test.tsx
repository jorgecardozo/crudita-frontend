// @vitest-environment happy-dom
//
// PointOfSaleForm's own responsibility regarding documents is just "render
// PosDocumentsSection (staged changes, applied on submit)" — the actual
// list/delete/upload behavior is owned and tested by PosDocumentsSection
// itself (see pos-documents-section.test.tsx). Since LUP-2273 the section
// renders in create mode too: picked files are uploaded inside
// createPointOfSaleAction once the point of sale exists.

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DocumentDto } from "@/lib/types";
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
  deleteDocumentAction: vi.fn(),
  uploadDocumentAction: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const documents: DocumentDto[] = [
  {
    id: 1,
    point_of_sale_id: 42,
    file_path: "docs/comprobante.pdf",
    created_at: "2026-01-15T00:00:00.000Z",
    created_by: "jdoe",
  },
];

describe("PointOfSaleForm — Documentos section wiring", () => {
  it("renders PosDocumentsSection with the given documents in edit mode", () => {
    render(
      <PointOfSaleForm
        mode="edit"
        posId={42}
        groupOptions={[]}
        allianceOptions={[]}
        documents={documents}
      />,
    );

    expect(screen.getByText("Documentos")).toBeTruthy();
    expect(screen.getByText("comprobante.pdf")).toBeTruthy();
  });

  it("renders the Documentos section in create mode (files staged for submit)", () => {
    render(
      <PointOfSaleForm mode="create" groupOptions={[]} allianceOptions={[]} />,
    );

    expect(screen.getByText("Documentos")).toBeTruthy();
  });

  it("forwards allowMultipleDocuments to PosDocumentsSection (defaults to false)", () => {
    render(
      <PointOfSaleForm
        mode="edit"
        posId={42}
        groupOptions={[]}
        allianceOptions={[]}
        documents={documents}
      />,
    );

    // Default is false — a point of sale with one document already
    // hides the upload button until PointOfSaleForm is explicitly told
    // otherwise via allowMultipleDocuments.
    expect(screen.queryByText("Cargar Documento")).toBeNull();
  });

  it("forwards allowMultipleDocuments=true to PosDocumentsSection", () => {
    render(
      <PointOfSaleForm
        mode="edit"
        posId={42}
        groupOptions={[]}
        allianceOptions={[]}
        documents={documents}
        allowMultipleDocuments={true}
      />,
    );

    expect(screen.getByText("Cargar Documento")).toBeTruthy();
  });
});

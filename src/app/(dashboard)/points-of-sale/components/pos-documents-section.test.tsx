// @vitest-environment happy-dom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DocumentDto } from "@/lib/types";
import {
  type PendingDocumentChanges,
  PosDocumentsSection,
} from "./pos-documents-section";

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

function renderSection(
  props: Partial<Parameters<typeof PosDocumentsSection>[0]> = {},
) {
  const onDocumentsChange = vi.fn<(changes: PendingDocumentChanges) => void>();
  render(
    <PosDocumentsSection
      initialDocuments={documents}
      allowMultipleDocuments={false}
      onDocumentsChange={onDocumentsChange}
      {...props}
    />,
  );
  return onDocumentsChange;
}

describe("PosDocumentsSection", () => {
  it("lists the existing documents", () => {
    renderSection();

    expect(screen.getByText("comprobante.pdf")).toBeTruthy();
  });

  it("shows an empty state when there are no documents", () => {
    renderSection({ initialDocuments: [] });

    expect(screen.getByText("No hay documentos cargados.")).toBeTruthy();
  });

  it("removes a document locally and reports its id in deleteIds", async () => {
    const onDocumentsChange = renderSection();

    await userEvent.click(screen.getByLabelText("Eliminar comprobante.pdf"));

    expect(screen.queryByText("comprobante.pdf")).toBeNull();
    expect(onDocumentsChange).toHaveBeenLastCalledWith({
      deleteIds: [1],
      newFiles: [],
    });
  });
});

describe("PosDocumentsSection — allowMultipleDocuments=false (one document per point of sale)", () => {
  it("hides Cargar Documento when a document already exists", () => {
    renderSection();

    expect(screen.queryByText("Cargar Documento")).toBeNull();
  });

  it("shows Cargar Documento again after removing the only document", async () => {
    renderSection();

    await userEvent.click(screen.getByLabelText("Eliminar comprobante.pdf"));

    expect(screen.getByText("Cargar Documento")).toBeTruthy();
  });
});

describe("PosDocumentsSection — allowMultipleDocuments=true", () => {
  it("keeps Cargar Documento visible even when a document already exists", () => {
    renderSection({ allowMultipleDocuments: true });

    expect(screen.getByText("Cargar Documento")).toBeTruthy();
  });
});

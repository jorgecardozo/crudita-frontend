// @vitest-environment happy-dom

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { uploadDocumentAction } from "../actions";
import { UploadDocumentDialog } from "./upload-document-dialog";

vi.mock("../actions", () => ({
  uploadDocumentAction: vi.fn(),
}));

const toastSuccess = vi.fn();
const toastError = vi.fn();
vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccess(...args),
    error: (...args: unknown[]) => toastError(...args),
  },
}));

const mockedUploadDocumentAction = uploadDocumentAction as ReturnType<
  typeof vi.fn
>;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function buildFile(): File {
  return new File([new Uint8Array(100)], "comprobante.pdf", {
    type: "application/pdf",
  });
}

describe("UploadDocumentDialog", () => {
  it("does not render its content when closed", () => {
    render(
      <UploadDocumentDialog
        pointOfSaleId={42}
        open={false}
        onOpenChange={vi.fn()}
      />,
    );

    expect(screen.queryByText("Cargar documento")).toBeNull();
  });

  it("disables the Subir button until a file is picked", () => {
    render(
      <UploadDocumentDialog
        pointOfSaleId={42}
        open={true}
        onOpenChange={vi.fn()}
      />,
    );

    const button = screen.getByRole("button", {
      name: /subir/i,
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it("uploads the picked file, toasts success, and closes on confirm", async () => {
    const document = {
      id: 1,
      point_of_sale_id: 42,
      file_path: "docs/comprobante.pdf",
      created_at: "2026-09-30T00:00:00.000Z",
      created_by: "jdoe",
    };
    mockedUploadDocumentAction.mockResolvedValue({
      success: true,
      data: document,
    });
    const onOpenChange = vi.fn();
    const onUploaded = vi.fn();

    render(
      <UploadDocumentDialog
        pointOfSaleId={42}
        open={true}
        onOpenChange={onOpenChange}
        onUploaded={onUploaded}
      />,
    );

    const input = screen.getByLabelText("Seleccionar documento");
    const file = buildFile();
    await userEvent.upload(input, file);

    await userEvent.click(screen.getByRole("button", { name: /subir/i }));

    await waitFor(() => {
      expect(mockedUploadDocumentAction).toHaveBeenCalledWith(42, file);
    });
    expect(toastSuccess).toHaveBeenCalled();
    expect(onUploaded).toHaveBeenCalledWith(document);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("toasts an error and keeps the dialog open when the upload fails", async () => {
    mockedUploadDocumentAction.mockResolvedValue({
      success: false,
      error: "Archivo demasiado grande",
    });
    const onOpenChange = vi.fn();

    render(
      <UploadDocumentDialog
        pointOfSaleId={42}
        open={true}
        onOpenChange={onOpenChange}
      />,
    );

    const input = screen.getByLabelText("Seleccionar documento");
    await userEvent.upload(input, buildFile());
    await userEvent.click(screen.getByRole("button", { name: /subir/i }));

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith("Archivo demasiado grande");
    });
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});

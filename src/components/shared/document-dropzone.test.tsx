// @vitest-environment happy-dom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DocumentDropzone } from "./document-dropzone";

afterEach(() => {
  cleanup();
});

function buildFile(name: string, type: string, sizeBytes = 100): File {
  return new File([new Uint8Array(sizeBytes)], name, { type });
}

describe("DocumentDropzone", () => {
  it("calls onFileSelect with a valid file picked via the input", async () => {
    const onFileSelect = vi.fn();
    render(<DocumentDropzone onFileSelect={onFileSelect} />);

    const input = screen.getByLabelText("Seleccionar documento");
    const file = buildFile("comprobante.pdf", "application/pdf");
    await userEvent.upload(input, file);

    expect(onFileSelect).toHaveBeenCalledWith(file);
  });

  it("rejects a file over maxSizeMb and shows a friendly error, without calling onFileSelect", async () => {
    const onFileSelect = vi.fn();
    // 0.001MB (~1KB) cap so a small test file already exceeds it — avoids
    // allocating a genuinely huge buffer just to trigger the "too large" path.
    render(<DocumentDropzone onFileSelect={onFileSelect} maxSizeMb={0.001} />);

    const input = screen.getByLabelText("Seleccionar documento");
    const file = buildFile("grande.pdf", "application/pdf", 5000);
    await userEvent.upload(input, file);

    expect(onFileSelect).not.toHaveBeenCalled();
    expect(screen.getByText(/supera el tamaño máximo permitido/i)).toBeTruthy();
  });

  // react-dropzone's underlying file-selector doesn't reliably populate
  // fileRejections for a MIME-type mismatch under happy-dom (the file is
  // silently dropped rather than routed through the rejection path — a
  // known test-environment limitation, not a real-browser one). The
  // reliably-testable guarantee here is that a disallowed type never
  // reaches onFileSelect. The message rendered for THIS specific
  // rejection code is verified separately, with useDropzone mocked
  // directly to sidestep the happy-dom limitation — see
  // document-dropzone.rejection-message.test.tsx.
  it("never calls onFileSelect for a disallowed file type", async () => {
    const onFileSelect = vi.fn();
    render(<DocumentDropzone onFileSelect={onFileSelect} />);

    const input = screen.getByLabelText("Seleccionar documento");
    const file = buildFile("notas.txt", "text/plain");
    await userEvent.upload(input, file);

    expect(onFileSelect).not.toHaveBeenCalled();
  });

  it("calls onFileSelect(null) when clearing an already-selected file", async () => {
    const onFileSelect = vi.fn();
    const file = buildFile("comprobante.pdf", "application/pdf");
    render(
      <DocumentDropzone onFileSelect={onFileSelect} selectedFile={file} />,
    );

    await userEvent.click(screen.getByLabelText("Quitar archivo"));

    expect(onFileSelect).toHaveBeenCalledWith(null);
  });

  it("shows the selected file's name instead of the drop target", () => {
    const file = buildFile("comprobante.pdf", "application/pdf");
    render(<DocumentDropzone onFileSelect={vi.fn()} selectedFile={file} />);

    expect(screen.getByText("comprobante.pdf")).toBeTruthy();
    expect(screen.queryByText(/Arrastrá el archivo aquí/i)).toBeNull();
  });
});

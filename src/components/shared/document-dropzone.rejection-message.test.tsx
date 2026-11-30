// @vitest-environment happy-dom
//
// react-dropzone's underlying file-selector doesn't reliably populate
// fileRejections for a MIME-type mismatch when a file is picked via
// userEvent.upload under happy-dom (see document-dropzone.test.tsx's
// "never calls onFileSelect for a disallowed file type" — that test can
// only verify the file is rejected, not which message renders for it).
// This file sidesteps that environment limitation by mocking
// useDropzone directly, so both rejectionMessage branches in
// document-dropzone.tsx can be asserted precisely regardless of
// happy-dom's file-type detection quirks.

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const useDropzoneMock = vi.fn();
vi.mock("react-dropzone", () => ({
  useDropzone: (...args: unknown[]) => useDropzoneMock(...args),
}));

import { DocumentDropzone } from "./document-dropzone";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function mockRejection(code: string) {
  useDropzoneMock.mockReturnValue({
    getRootProps: () => ({}),
    getInputProps: () => ({}),
    isDragActive: false,
    fileRejections: [
      {
        file: new File([], "rejected"),
        errors: [{ code, message: code }],
      },
    ],
  });
}

describe("DocumentDropzone — rejection message rendering (mocked react-dropzone)", () => {
  it("shows the disallowed-type message for a file-invalid-type rejection", () => {
    mockRejection("file-invalid-type");

    render(<DocumentDropzone onFileSelect={vi.fn()} />);

    expect(
      screen.getByText("Tipo de archivo no permitido. Usá PDF, JPG o PNG."),
    ).toBeTruthy();
  });

  it("shows the max-size message for a file-too-large rejection", () => {
    mockRejection("file-too-large");

    render(<DocumentDropzone onFileSelect={vi.fn()} maxSizeMb={5} />);

    expect(
      screen.getByText("El archivo supera el tamaño máximo permitido (5MB)."),
    ).toBeTruthy();
  });

  it("shows no message for an unrecognized rejection code", () => {
    mockRejection("too-many-files");

    render(<DocumentDropzone onFileSelect={vi.fn()} />);

    expect(screen.queryByText(/permitido/i)).toBeNull();
  });
});

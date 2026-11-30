"use client";

import { FileUp, X } from "lucide-react";
import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { cn } from "@/lib/utils";

const DEFAULT_ACCEPT: Record<string, string[]> = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
};
const DEFAULT_MAX_SIZE_MB = 10;

interface DocumentDropzoneProps {
  /** Called with the picked file, or null when the user clears the current selection. */
  onFileSelect: (file: File | null) => void;
  /** Currently selected file, if any — controlled by the parent. */
  selectedFile?: File | null;
  /** MIME type → extensions map. Defaults to PDF/JPG/PNG. */
  accept?: Record<string, string[]>;
  maxSizeMb?: number;
  disabled?: boolean;
}

/**
 * Drag-and-drop (or click-to-browse) file picker, built on react-dropzone.
 * Purely presentational — it never uploads anything itself, it just hands
 * the picked File to the parent via onFileSelect. Reused by
 * UploadDocumentDialog (existing point of sale) and the "create" mode of
 * PointOfSaleForm (file travels embedded in the creation request).
 */
export function DocumentDropzone({
  onFileSelect,
  selectedFile,
  accept = DEFAULT_ACCEPT,
  maxSizeMb = DEFAULT_MAX_SIZE_MB,
  disabled = false,
}: DocumentDropzoneProps) {
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles[0]) onFileSelect(acceptedFiles[0]);
    },
    [onFileSelect],
  );

  const { getRootProps, getInputProps, isDragActive, fileRejections } =
    useDropzone({
      onDrop,
      accept,
      maxSize: maxSizeMb * 1024 * 1024,
      maxFiles: 1,
      multiple: false,
      disabled: disabled || !!selectedFile,
    });

  const rejection = fileRejections[0]?.errors[0]?.code;
  const rejectionMessage =
    rejection === "file-too-large"
      ? `El archivo supera el tamaño máximo permitido (${maxSizeMb}MB).`
      : rejection === "file-invalid-type"
        ? "Tipo de archivo no permitido. Usá PDF, JPG o PNG."
        : undefined;

  if (selectedFile) {
    return (
      <div className="flex items-center justify-between rounded-md border border-input bg-muted/30 px-3 py-2">
        <span className="truncate text-sm">{selectedFile.name}</span>
        <button
          type="button"
          onClick={() => onFileSelect(null)}
          className="text-muted-foreground hover:text-foreground"
          aria-label="Quitar archivo"
        >
          <X className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <div>
      <div
        {...getRootProps()}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-input px-6 py-8 text-center transition-colors",
          isDragActive && "border-primary bg-primary/5",
          disabled && "cursor-not-allowed opacity-50",
        )}
      >
        <input {...getInputProps()} aria-label="Seleccionar documento" />
        <FileUp className="size-6 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          Arrastrá el archivo aquí o hacé click para seleccionar
        </p>
        <p className="text-xs text-muted-foreground">
          PDF, JPG o PNG — máx. {maxSizeMb}MB
        </p>
      </div>
      {rejectionMessage && (
        <p className="mt-1 text-sm text-destructive">{rejectionMessage}</p>
      )}
    </div>
  );
}

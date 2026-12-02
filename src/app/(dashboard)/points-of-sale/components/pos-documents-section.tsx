"use client";

import { Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/design-system/button";
import { Typography } from "@/components/design-system/typography";
import type { DocumentDto } from "@/lib/types";

/** Best-effort display name for a document — the last path segment of file_path. */
export function documentFileName(doc: DocumentDto): string {
  return doc.file_path.split("/").pop() || doc.file_path;
}

/** What the parent form needs to persist on "Guardar". */
export interface PendingDocumentChanges {
  /** Ids of existing documents to DELETE. */
  deleteIds: number[];
  /** New files to upload. */
  newFiles: File[];
}

/** Upper-cased file extension for display, e.g. "PDF". */
function fileTypeLabel(name: string): string {
  const ext = name.split(".").pop();
  return ext && ext !== name ? ext.toUpperCase() : "Archivo";
}

/** Human-readable size, e.g. "850 KB" / "2.4 MB". */
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
}

interface PosDocumentsSectionProps {
  initialDocuments: DocumentDto[];
  /** AppConfig FrontFeatureFlags -> allowMultiplePosDocuments. */
  allowMultipleDocuments: boolean;
  /** Called on every local add/remove so the form can persist on submit. */
  onDocumentsChange: (changes: PendingDocumentChanges) => void;
}

interface PendingFile {
  key: string;
  file: File;
}

export function PosDocumentsSection({
  initialDocuments,
  allowMultipleDocuments,
  onDocumentsChange,
}: PosDocumentsSectionProps) {
  const [documents, setDocuments] = useState<DocumentDto[]>(initialDocuments);
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const emit = (docs: DocumentDto[], files: PendingFile[]) => {
    const keptIds = new Set(docs.map((d) => d.id));
    onDocumentsChange({
      deleteIds: initialDocuments
        .filter((d) => !keptIds.has(d.id))
        .map((d) => d.id),
      newFiles: files.map((f) => f.file),
    });
  };

  const removeDocument = (doc: DocumentDto) => {
    const next = documents.filter((d) => d.id !== doc.id);
    setDocuments(next);
    emit(next, pendingFiles);
  };

  const removePendingFile = (key: string) => {
    const next = pendingFiles.filter((f) => f.key !== key);
    setPendingFiles(next);
    emit(documents, next);
  };

  const addFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const incoming = Array.from(files).map((file) => ({
      key: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
      file,
    }));
    const next = allowMultipleDocuments
      ? [...pendingFiles, ...incoming]
      : [...pendingFiles, ...incoming].slice(-1); // keep the newest only
    setPendingFiles(next);
    emit(documents, next);
  };

  const totalCount = documents.length + pendingFiles.length;

  return (
    <div>
      <Typography variant="h3" className="mb-3">
        Documentos
      </Typography>
      <div className="space-y-2">
        {totalCount === 0 && (
          <Typography variant="subtitle2">
            No hay documentos cargados.
          </Typography>
        )}
        {documents.map((doc) => (
          <div
            key={doc.id}
            className="flex items-center justify-between rounded-md border border-input px-3 py-2"
          >
            <div className="min-w-0">
              <Typography variant="body1" className="truncate font-medium">
                {documentFileName(doc)}
              </Typography>
              <Typography variant="caption">
                {fileTypeLabel(documentFileName(doc))}
                {" · "}
                Cargado el{" "}
                {new Date(doc.created_at).toLocaleDateString("es-AR")}
                {doc.created_by ? ` por ${doc.created_by}` : ""}
              </Typography>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => removeDocument(doc)}
              aria-label={`Eliminar ${documentFileName(doc)}`}
              className="text-lupita-blue hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
        {pendingFiles.map((p) => (
          <div
            key={p.key}
            className="flex items-center justify-between rounded-md border border-dashed border-input px-3 py-2"
          >
            <div className="min-w-0">
              <Typography variant="body1" className="truncate font-medium">
                {p.file.name}
              </Typography>
              <Typography variant="caption">
                {fileTypeLabel(p.file.name)}
                {" · "}
                {formatFileSize(p.file.size)}
                {" · "}
                Pendiente — se sube al guardar
              </Typography>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => removePendingFile(p.key)}
              aria-label={`Quitar ${p.file.name}`}
              className="text-lupita-blue hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
      </div>
      {(allowMultipleDocuments || totalCount === 0) && (
        <>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            aria-label="Seleccionar documento"
            multiple={allowMultipleDocuments}
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="blue-outline"
            className="mt-3"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="mr-2 size-4" />
            Cargar Documento
          </Button>
        </>
      )}
    </div>
  );
}

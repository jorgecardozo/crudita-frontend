"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DocumentDropzone } from "@/components/shared/document-dropzone";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { DocumentDto } from "@/lib/types";
import { uploadDocumentAction } from "../actions";

interface UploadDocumentDialogProps {
  pointOfSaleId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the newly-created document after a successful upload. */
  onUploaded?: (document: DocumentDto) => void;
}

/**
 * Modal to attach a document to an EXISTING point of sale — uploads
 * immediately against the dedicated /documents endpoint on confirm (does
 * not touch the point of sale's own record). Shared between the list view's
 * "Cargar documento" row action and the edit view's document management
 * section.
 *
 * Lives inside the points-of-sale feature module (not components/shared)
 * on purpose: it imports uploadDocumentAction and bakes in "point of sale"
 * / "documento" domain language, so it isn't actually generic — placing it
 * in shared would hide a feature dependency behind a directory that's
 * supposed to have none.
 */
export function UploadDocumentDialog({
  pointOfSaleId,
  open,
  onOpenChange,
  onUploaded,
}: UploadDocumentDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleOpenChange = (next: boolean) => {
    if (!isUploading) {
      setFile(null);
      onOpenChange(next);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setIsUploading(true);
    try {
      const result = await uploadDocumentAction(pointOfSaleId, file);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Documento cargado exitosamente");
      onUploaded?.(result.data);
      setFile(null);
      onOpenChange(false);
    } catch {
      toast.error("Ocurrió un error. Intente nuevamente.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cargar documento</DialogTitle>
          <DialogDescription>
            Seleccioná el archivo que querés asociar a este punto de venta.
          </DialogDescription>
        </DialogHeader>

        <DocumentDropzone
          onFileSelect={setFile}
          selectedFile={file}
          disabled={isUploading}
        />

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isUploading}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleUpload}
            disabled={!file || isUploading}
          >
            {isUploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Subir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

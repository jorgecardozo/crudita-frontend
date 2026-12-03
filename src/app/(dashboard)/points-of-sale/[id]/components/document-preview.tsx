"use client";

// Libraries
import { Download, Eye } from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/design-system/dialog";
// Components
import { Skeleton } from "@/components/design-system/skeleton";

// Types
import type { DocumentDto } from "@/lib/types";

export function DocumentActions({
  posId,
  document,
}: {
  posId: number;
  document: DocumentDto;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const baseUrl = `/api/points-of-sale/${posId}/documents/${document.id}/content`;
  const filename = document.original_filename ?? document.file_path;

  return (
    <div className="flex items-center gap-1">
      <button
        aria-label={`Previsualizar ${filename}`}
        className="cursor-pointer rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
        onClick={() => {
          setLoading(true);
          setOpen(true);
        }}
        title="Previsualizar"
        type="button"
      >
        <Eye className="size-4" />
      </button>
      <a
        aria-label={`Descargar ${filename}`}
        className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
        download={filename}
        href={`${baseUrl}?download=1`}
        title="Descargar"
      >
        <Download className="size-4" />
      </a>
      <Dialog
        onOpenChange={(next) => {
          setOpen(next);
          if (next) setLoading(true);
        }}
        open={open}
      >
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="pr-8 text-sm font-medium">
              {filename}
            </DialogTitle>
          </DialogHeader>
          <div className="relative">
            {loading && (
              <output
                aria-label="Cargando documento"
                aria-live="polite"
                className="absolute inset-0 block rounded-md border bg-card p-6"
              >
                <div className="flex h-full flex-col gap-4">
                  <Skeleton className="h-6 w-2/5" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-11/12" />
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-40 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-11/12" />
                  <Skeleton className="h-4 w-3/5" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-28 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                </div>
              </output>
            )}
            <iframe
              className="h-[75vh] w-full rounded-md border"
              onLoad={() => setLoading(false)}
              src={baseUrl}
              title={filename}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

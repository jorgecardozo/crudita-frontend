"use client";

// Libraries
import type { ColumnDef } from "@tanstack/react-table";
import {
  MoreHorizontal,
  Pencil,
  ToggleLeft,
  Trash2,
  Upload,
  UserRoundCog,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

// Components
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SortableHeader } from "@/components/ui/data-table/sortable-header";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROUTES } from "@/lib/routes";
// Types
import type { DocumentDto, PointOfSaleDto } from "@/lib/types";
// Actions
import {
  deleteDocumentAction,
  togglePointOfSaleStatusAction,
} from "../actions";

import { documentFileName } from "./pos-documents-section";
import { UploadDocumentDialog } from "./upload-document-dialog";

/** Display name for a document — prefers original_filename, falls back to the file_path basename. */
function documentDisplayName(doc: DocumentDto): string {
  return doc.original_filename || documentFileName(doc);
}

/** Short type label for tooltips/descriptions — the MIME subtype or the extension. */
function documentTypeLabel(doc: DocumentDto): string {
  if (doc.content_type) {
    const subtype = doc.content_type.split("/").pop() ?? doc.content_type;
    return subtype.toUpperCase();
  }
  const ext = documentDisplayName(doc).split(".").pop();
  return ext ? ext.toUpperCase() : "Archivo";
}

interface PointOfSaleActionsProps {
  pos: PointOfSaleDto;
  /** AppConfig FrontFeatureFlags -> allowMultiplePosDocuments. */
  allowMultipleDocuments: boolean;
}

export function PointOfSaleActions({
  pos,
  allowMultipleDocuments,
}: PointOfSaleActionsProps) {
  const router = useRouter();
  const [isToggling, setIsToggling] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [showDeleteDocConfirm, setShowDeleteDocConfirm] = useState(false);
  const [isDeletingDocument, setIsDeletingDocument] = useState(false);
  // When multiple documents aren't allowed, a point of sale that already
  // has one shows a delete action here instead of letting the user add
  // another — same rule PosDocumentsSection enforces in the edit view.
  const existingDocument = !allowMultipleDocuments
    ? pos.documents[0]
    : undefined;

  const handleToggleStatus = async () => {
    setIsToggling(true);
    try {
      const result = await togglePointOfSaleStatusAction(pos.id, pos.active);
      if (result.success) {
        toast.success(
          pos.active
            ? `Punto de venta "${pos.business_name}" inhabilitado`
            : `Punto de venta "${pos.business_name}" habilitado`,
        );
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("Error al cambiar el estado del punto de venta.");
    } finally {
      setIsToggling(false);
      setShowConfirm(false);
    }
  };

  const handleDeleteDocument = async () => {
    if (!existingDocument) return;
    setIsDeletingDocument(true);
    try {
      const result = await deleteDocumentAction(existingDocument.id, pos.id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Documento eliminado exitosamente");
      router.refresh();
    } catch {
      toast.error("Ocurrió un error. Intente nuevamente.");
    } finally {
      setIsDeletingDocument(false);
      setShowDeleteDocConfirm(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm">
            <MoreHorizontal className="size-4" />
            <span className="sr-only">Acciones</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onClick={() => router.push(`/points-of-sale/${pos.id}/edit`)}
          >
            <Pencil className="mr-2 size-3.5" />
            Editar
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() =>
              router.push(ROUTES.POINT_OF_SALE_ASSIGN_OFFICER(pos.id))
            }
          >
            <UserRoundCog className="mr-2 size-3.5" />
            Asignar Oficial
          </DropdownMenuItem>
          {existingDocument ? (
            <DropdownMenuItem
              title={`Eliminar ${documentDisplayName(existingDocument)} (${documentTypeLabel(existingDocument)})`}
              onClick={() => setShowDeleteDocConfirm(true)}
            >
              <Trash2 className="mr-2 size-3.5" />
              Eliminar Documento
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => setShowUploadDialog(true)}>
              <Upload className="mr-2 size-3.5" />
              Cargar Documento
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setShowConfirm(true)}>
            <ToggleLeft className="mr-2 size-3.5" />
            {pos.active ? "Inhabilitar" : "Habilitar"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={showConfirm}
        onOpenChange={setShowConfirm}
        title={
          pos.active ? "Inhabilitar Punto de Venta" : "Habilitar Punto de Venta"
        }
        description={
          pos.active
            ? `¿Está seguro que desea inhabilitar el punto de venta "${pos.business_name}" (código ${pos.code})?`
            : `¿Está seguro que desea habilitar el punto de venta "${pos.business_name}" (código ${pos.code})?`
        }
        confirmLabel={pos.active ? "Inhabilitar" : "Habilitar"}
        variant={pos.active ? "destructive" : "default"}
        onConfirm={handleToggleStatus}
        isPending={isToggling}
      />

      <ConfirmDialog
        open={showDeleteDocConfirm}
        onOpenChange={(open) => {
          if (!open && !isDeletingDocument) setShowDeleteDocConfirm(false);
        }}
        title="Eliminar Documento"
        description={`¿Está seguro que desea eliminar el documento "${
          existingDocument ? documentDisplayName(existingDocument) : ""
        }" (${
          existingDocument ? documentTypeLabel(existingDocument) : ""
        }) del punto de venta "${pos.business_name}" (código ${pos.code})?`}
        confirmLabel="Eliminar"
        variant="destructive"
        onConfirm={handleDeleteDocument}
        isPending={isDeletingDocument}
      />

      <UploadDocumentDialog
        pointOfSaleId={pos.id}
        open={showUploadDialog}
        onOpenChange={setShowUploadDialog}
        onUploaded={() => router.refresh()}
      />
    </>
  );
}

export function getPointOfSaleColumns(
  allowMultipleDocuments: boolean,
): ColumnDef<PointOfSaleDto>[] {
  return [
    {
      accessorKey: "code",
      header: ({ column }) => <SortableHeader column={column} label="Código" />,
      meta: { label: "Código" },
    },
    {
      accessorKey: "type",
      header: ({ column }) => <SortableHeader column={column} label="Tipo" />,
      meta: { label: "Tipo" },
    },
    {
      accessorKey: "cuit",
      header: "CUIT",
      meta: { label: "CUIT" },
    },
    {
      accessorKey: "business_name",
      header: ({ column }) => (
        <SortableHeader column={column} label="Razón Social" />
      ),
      meta: { label: "Razón Social" },
      cell: ({ row }) => (
        <Link
          className="font-medium text-blue-600 hover:underline"
          href={ROUTES.POINT_OF_SALE_DETAIL(row.original.id)}
        >
          {row.original.business_name}
        </Link>
      ),
    },
    {
      id: "group",
      header: "Grupo",
      meta: { label: "Grupo" },
      cell: ({ row }) =>
        row.original.group?.description ?? row.original.group?.code ?? "—",
    },
    {
      id: "province",
      header: "Provincia",
      meta: { label: "Provincia" },
      cell: ({ row }) =>
        row.original.contact_information?.province?.name ?? "—",
    },
    {
      accessorKey: "vehicle_kind",
      header: "Tipo Vehículo",
      meta: { label: "Tipo Vehículo" },
    },
    {
      id: "active",
      header: "Estado",
      meta: { label: "Estado" },
      cell: ({ row }) => {
        const active = row.original.active;
        return (
          <Badge variant={active ? "success" : "secondary"}>
            {active ? "Activo" : "Inactivo"}
          </Badge>
        );
      },
    },
    {
      id: "actions",
      header: "Acciones",
      enableHiding: false,
      cell: ({ row }) => (
        <PointOfSaleActions
          pos={row.original}
          allowMultipleDocuments={allowMultipleDocuments}
        />
      ),
    },
  ];
}

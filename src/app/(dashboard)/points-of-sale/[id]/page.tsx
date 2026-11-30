// Libraries
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

// Components
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
// Libs
import { ROUTES } from "@/lib/routes";
import type { UserAssignmentDto, UserGrpcDto } from "@/lib/types";
import {
  fetchPointOfSaleById,
  fetchPosDocumentsOrEmpty,
  fetchPosOfficersOrEmpty,
} from "../_services/pos.service";
import { DocumentActions } from "./components/document-preview";
import { OfficerHistoryTable } from "./components/officer-history-table";

function fullName(user?: UserGrpcDto | null) {
  return user ? `${user.last_name}, ${user.first_name}` : "—";
}

function Section({
  title,
  titleExtra,
  children,
  className,
}: {
  title: string;
  titleExtra?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-xl border bg-card p-4 shadow-sm ${className ?? ""}`}
    >
      <div className="mb-3 flex items-center gap-2">
        <h2 className="text-base font-semibold">{title}</h2>
        {titleExtra}
      </div>
      {children}
    </section>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(8rem,1fr)_minmax(0,2fr)] border-b py-1 text-sm last:border-0">
      <dt className="font-medium text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function OfficerHistory({ assignments }: { assignments: UserAssignmentDto[] }) {
  return (
    <Section title="Historial de oficiales">
      <OfficerHistoryTable assignments={assignments} />
    </Section>
  );
}

function Documents({
  posId,
  documents,
}: {
  posId: number;
  documents: Awaited<ReturnType<typeof fetchPosDocumentsOrEmpty>>;
}) {
  return (
    <Section
      title="Contrato"
      titleExtra={
        <Badge variant={documents.length === 0 ? "secondary" : "success"}>
          {documents.length === 0 ? "No" : "Sí"}
        </Badge>
      }
    >
      {documents.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sin documentos.</p>
      ) : (
        <div className="space-y-2">
          {documents.map((document) => (
            <div
              className="flex items-center justify-between rounded-md border p-2 text-sm"
              key={document.id}
            >
              <span className="truncate">
                {document.original_filename ?? document.file_path}
              </span>
              <DocumentActions document={document} posId={posId} />
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}

export default async function PointOfSaleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const posId = Number(id);
  if (!Number.isInteger(posId)) notFound();

  const [pos, documents, officers] = await Promise.all([
    fetchPointOfSaleById(posId),
    fetchPosDocumentsOrEmpty(posId),
    fetchPosOfficersOrEmpty(posId),
  ]);

  if (!pos) notFound();
  const contact = pos.contact_information;
  const currentOfficer =
    officers.find((assignment) => !assignment.end_date)?.officer ?? pos.officer;
  const isCommercializadora = pos.type === "COMERCIALIZADORA";

  return (
    <div className="space-y-4">
      <Button asChild size="sm" variant="outline">
        <Link href={ROUTES.POINTS_OF_SALE}>
          <ArrowLeft className="size-4" />
          Volver
        </Link>
      </Button>
      <header className="rounded-xl border bg-card px-4 py-3 shadow-sm">
        <p className="text-xs text-muted-foreground">Puntos de venta</p>
        <h1 className="mt-0.5 text-xl font-bold">{pos.business_name}</h1>
        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm">
          <span>ID: {pos.id}</span>
          <span>·</span>
          <span>CUIT: {pos.cuit || "—"}</span>
          <Badge variant={pos.active ? "success" : "secondary"}>
            {pos.active ? "Activo" : "Inactivo"}
          </Badge>
        </div>
      </header>

      <div className="grid items-stretch gap-4 lg:grid-cols-3">
        <Section className="h-full" title="Datos del punto de venta">
          <dl>
            <InfoRow label="Razón social" value={pos.business_name} />
            <InfoRow label="CUIT" value={pos.cuit || "—"} />
            <InfoRow label="Grupo" value={pos.group?.description ?? "—"} />
            <InfoRow
              label="Tipo de vehículos"
              value={pos.vehicle_kind || "—"}
            />
            <InfoRow label="Dirección" value={contact?.address || "—"} />
            <InfoRow label="Ciudad" value={contact?.locality?.name || "—"} />
            <InfoRow label="Provincia" value={contact?.province?.name || "—"} />
            <InfoRow label="CP" value={contact?.zip_code || "—"} />
          </dl>
        </Section>
        <Section className="h-full" title="Punto de venta">
          <dl>
            <InfoRow label="Tipo" value={pos.type || "—"} />
            <InfoRow
              label="Comercializadora"
              value={isCommercializadora ? "Sí" : "No"}
            />
            <InfoRow label="Nro. de prescriptor" value={pos.code || "—"} />
            <InfoRow
              label="Oficial"
              value={
                currentOfficer ? (
                  <Link
                    className="text-blue-600 hover:underline"
                    href={ROUTES.OFFICER_DETAIL(currentOfficer.id)}
                  >
                    {fullName(currentOfficer)}
                  </Link>
                ) : (
                  "—"
                )
              }
            />
            <InfoRow
              label="Estado"
              value={pos.active ? "Activo" : "Inactivo"}
            />
          </dl>
        </Section>
        <div className="flex flex-col gap-4">
          <Documents
            posId={posId}
            documents={documents.length ? documents : (pos.documents ?? [])}
          />
          <Section className="flex-1" title="Información de contacto">
            <dl>
              <InfoRow label="Contacto" value={contact?.contact_name || "—"} />
              <InfoRow
                label="Teléfono"
                value={
                  contact?.area_code || contact?.phone
                    ? `${contact.area_code ?? ""} ${contact.phone ?? ""}`.trim()
                    : "—"
                }
              />
              <InfoRow label="E-mail" value={contact?.contact_email || "—"} />
            </dl>
          </Section>
        </div>
      </div>

      <OfficerHistory assignments={officers} />
    </div>
  );
}

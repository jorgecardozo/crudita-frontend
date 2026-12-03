// Libraries
import {
  ArrowLeft,
  Building2,
  FileText,
  Info,
  Phone,
  UserRoundCog,
  Users,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
// Components
import { Avatar } from "@/components/design-system/avatar";
import { Badge } from "@/components/design-system/badge";
import { Button } from "@/components/design-system/button";
import { Typography } from "@/components/design-system/typography";
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { RecordCount, Section } from "@/components/shared/detail-section";
import { glassCardClassName } from "@/components/shared/page-header";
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

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(8rem,1fr)_minmax(0,2fr)] border-b py-1 text-sm last:border-0">
      <Typography
        variant="body1"
        component="dt"
        className="font-medium text-muted-foreground"
      >
        {label}
      </Typography>
      <dd>{value}</dd>
    </div>
  );
}

function OfficerHistory({ assignments }: { assignments: UserAssignmentDto[] }) {
  return (
    <Section
      icon={Users}
      title="Historial de oficiales"
      description="Oficiales asociados al punto de venta"
      titleExtra={<RecordCount count={assignments.length} />}
    >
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
      icon={FileText}
      title="Contrato"
      description="Documentación asociada al punto de venta"
      titleExtra={
        <Badge variant={documents.length === 0 ? "neutral" : "success"}>
          {documents.length === 0 ? "No" : "Sí"}
        </Badge>
      }
    >
      {documents.length === 0 ? (
        <Typography variant="body1" className="text-muted-foreground">
          Sin documentos.
        </Typography>
      ) : (
        <div className="space-y-2">
          {documents.map((document) => (
            <div
              className="flex items-center justify-between rounded-md border p-2 text-sm"
              key={document.id}
            >
              <Typography variant="body1" component="span" className="truncate">
                {document.original_filename ?? document.file_path}
              </Typography>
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
  const initials = pos.business_name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Breadcrumb
            items={[
              { label: "Puntos de Venta", href: ROUTES.POINTS_OF_SALE },
              { label: "Detalle del punto de venta" },
            ]}
          />
          <Typography variant="h1" className="mt-1">
            Detalle del punto de venta
          </Typography>
          <Typography variant="subtitle2">
            Información y asignaciones del punto de venta
          </Typography>
        </div>
        <Button
          asChild
          size="sm"
          variant="secondary-outline"
          className="shrink-0"
        >
          <Link href={ROUTES.POINTS_OF_SALE}>
            <ArrowLeft className="size-4" />
            Volver
          </Link>
        </Button>
      </div>

      <header
        className={`${glassCardClassName} flex flex-wrap items-center gap-4 p-4`}
      >
        <Avatar size="lg">{initials || "—"}</Avatar>
        <div className="min-w-0 flex-1">
          <Typography variant="caption">Punto de venta</Typography>
          <Typography variant="h2" className="mt-0.5">
            {pos.business_name}
          </Typography>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            {/* One text node, not three separate spans: wrapping them as
                independent flex children could leave the "·" stranded
                alone on its own line on a narrow screen. */}
            <Typography variant="body1" component="span">
              ID: {pos.id} · CUIT: {pos.cuit || "—"}
            </Typography>
            <Badge
              variant={pos.active ? "success" : "neutral"}
              className="min-w-20"
            >
              {pos.active ? "Activo" : "Inactivo"}
            </Badge>
          </div>
        </div>
        {currentOfficer && (
          <div className="flex w-full shrink-0 items-center gap-3 border-t pt-4 sm:w-auto sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
            <Avatar size="sm">
              <UserRoundCog className="size-4" />
            </Avatar>
            <div>
              <Typography variant="caption" className="block">
                Oficial vigente
              </Typography>
              <Link
                className="font-semibold text-lupita-blue hover:underline"
                href={ROUTES.OFFICER_DETAIL(currentOfficer.id)}
              >
                {fullName(currentOfficer)}
              </Link>
            </div>
          </div>
        )}
      </header>

      <div className="grid items-stretch gap-4 lg:grid-cols-3">
        <Section
          className="h-full"
          icon={Building2}
          title="Datos del punto de venta"
          description="Información comercial y de ubicación"
        >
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
        <Section
          className="h-full"
          icon={Info}
          title="Punto de venta"
          description="Tipo, prescriptor y oficial asignado"
        >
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
                    className="text-lupita-blue hover:underline"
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
              value={
                <Badge variant={pos.active ? "success" : "neutral"}>
                  {pos.active ? "Activo" : "Inactivo"}
                </Badge>
              }
            />
          </dl>
        </Section>
        <div className="flex flex-col gap-4">
          <Documents
            posId={posId}
            documents={documents.length ? documents : (pos.documents ?? [])}
          />
          <Section
            className="flex-1"
            icon={Phone}
            title="Información de contacto"
            description="Datos de contacto del punto de venta"
          >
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

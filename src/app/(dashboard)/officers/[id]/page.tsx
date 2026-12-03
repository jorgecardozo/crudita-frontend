// Libraries
import { ArrowLeft, IdCard, Store, UserRoundCog, Users } from "lucide-react";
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
// Types
import type {
  PointOfSaleAssignmentDto,
  UserGrpcDto,
  UserRelationDto,
} from "@/lib/types";
// Libs
import {
  fetchOfficerById,
  fetchOfficerPointsOfSale,
  fetchOfficerSupervisors,
} from "../_services/officer.service";

import { DetailQueryControls } from "./components/detail-query-controls";
import { PosAssignmentsTable } from "./components/pos-assignments-table";
import { SupervisorHistoryTable } from "./components/supervisor-history-table";

function displayDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("es-AR").format(date);
}

function fullName(user?: UserGrpcDto | null) {
  return user ? `${user.last_name}, ${user.first_name}` : "—";
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(7rem,1fr)_minmax(0,2fr)] border-b py-1.5 text-sm last:border-0">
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

function SupervisorHistory({
  assignments,
}: {
  assignments: UserRelationDto[];
}) {
  return (
    <Section
      className="h-full"
      icon={Users}
      title="Historial de supervisores"
      description="Supervisores asociados al oficial"
      titleExtra={<RecordCount count={assignments.length} />}
    >
      <SupervisorHistoryTable assignments={assignments} />
    </Section>
  );
}

function PosAssignments({
  assignments,
  query,
}: {
  assignments: PointOfSaleAssignmentDto[];
  query: string;
}) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filtered = assignments.filter(({ point_of_sale: pos }) =>
    [pos.business_name, String(pos.code), pos.cuit]
      .filter(Boolean)
      .some((value) => value.toLocaleLowerCase().includes(normalizedQuery)),
  );

  return (
    <Section
      icon={Store}
      title="Asignaciones"
      description="Puntos de venta asociados al oficial"
      titleExtra={<RecordCount count={filtered.length} />}
    >
      <div className="space-y-4">
        <DetailQueryControls />
        <PosAssignmentsTable assignments={filtered} />
      </div>
    </Section>
  );
}

export default async function OfficerDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ query?: string }>;
}) {
  const { id } = await params;
  const paramsValue = await searchParams;
  const [officer, supervisors, assignments] = await Promise.all([
    fetchOfficerById(id),
    fetchOfficerSupervisors(id),
    fetchOfficerPointsOfSale(id),
  ]);

  if (!officer) notFound();

  const query = paramsValue.query ?? "";
  const enabled =
    officer.user_app_enabled === true || officer.user_app_enabled === 1;
  const currentSupervisorAssignment = supervisors.find((a) => !a.end_date);
  const currentSupervisor =
    currentSupervisorAssignment?.related_user ??
    currentSupervisorAssignment?.user;
  const initials =
    `${officer.last_name?.[0] ?? ""}${officer.first_name?.[0] ?? ""}`.toUpperCase();

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Breadcrumb
            items={[
              { label: "Oficiales", href: ROUTES.OFFICERS },
              { label: "Detalle del oficial" },
            ]}
          />
          <Typography variant="h1" className="mt-1">
            Detalle del oficial
          </Typography>
          <Typography variant="subtitle2">
            Información y asignaciones del oficial comercial
          </Typography>
        </div>
        <Button
          asChild
          size="sm"
          variant="secondary-outline"
          className="shrink-0"
        >
          <Link href={ROUTES.OFFICERS}>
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
          <Typography variant="caption">Oficial comercial</Typography>
          <Typography variant="h2" className="mt-0.5">
            {fullName(officer)}
          </Typography>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            {/* One text node, not three separate spans: on a narrow
                screen, wrapping "Legajo: X" / "·" / "ID: X" as independent
                flex children could leave the "·" stranded alone on its
                own line. */}
            <Typography variant="body1" component="span">
              Legajo: {officer.legajo || "—"} · ID: {officer.id}
            </Typography>
            <Badge
              variant={enabled ? "success" : "neutral"}
              className="min-w-20"
            >
              {enabled ? "Vigente" : "Inactivo"}
            </Badge>
          </div>
        </div>
        {currentSupervisor && (
          <div className="flex w-full shrink-0 items-center gap-3 border-t pt-4 sm:w-auto sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
            <Avatar size="sm">
              <UserRoundCog className="size-4" />
            </Avatar>
            <div>
              <Typography variant="caption">Supervisor vigente</Typography>
              {/* No dedicated supervisor detail page exists yet (only the
                  reassign-manager /edit route) -- plain text, not a link
                  to somewhere that 404s. */}
              <Typography variant="h4" component="p">
                {fullName(currentSupervisor)}
              </Typography>
            </div>
          </div>
        )}
      </header>

      <div className="grid gap-4 lg:grid-cols-3">
        <Section
          icon={IdCard}
          title="Datos del oficial"
          description="Información personal y de registro"
        >
          <dl>
            <InfoRow label="DNI" value={officer.id} />
            <InfoRow label="Nombre y apellido" value={fullName(officer)} />
            <InfoRow label="CUITL" value={officer.cuitl || "—"} />
            <InfoRow label="Legajo" value={officer.legajo || "—"} />
            <InfoRow
              label="Creado el"
              value={displayDate(officer.creation_date)}
            />
            <InfoRow
              label="Actualizado el"
              value={displayDate(officer.last_modified_date)}
            />
            <InfoRow
              label="Estado"
              value={
                <Badge variant={enabled ? "success" : "neutral"}>
                  {enabled ? "Activo" : "Inactivo"}
                </Badge>
              }
            />
          </dl>
        </Section>
        <div className="lg:col-span-2">
          <SupervisorHistory assignments={supervisors} />
        </div>
      </div>

      <PosAssignments assignments={assignments} query={query} />
    </div>
  );
}

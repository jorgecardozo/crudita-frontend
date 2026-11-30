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

function Section({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-xl border bg-card p-4 shadow-sm ${className ?? ""}`}
    >
      <h2 className="mb-3 text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(7rem,1fr)_minmax(0,2fr)] border-b py-1.5 text-sm last:border-0">
      <dt className="font-medium text-muted-foreground">{label}</dt>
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
    <Section className="h-full" title="Historial de supervisores">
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
    <Section title="Asignaciones">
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

  return (
    <div className="space-y-4">
      <Button asChild size="sm" variant="outline">
        <Link href={ROUTES.OFFICERS}>
          <ArrowLeft className="size-4" />
          Volver
        </Link>
      </Button>
      <header className="rounded-xl border bg-card p-4 shadow-sm">
        <p className="text-xs text-muted-foreground">Oficial comercial</p>
        <h1 className="mt-0.5 text-xl font-bold">{fullName(officer)}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span>Legajo: {officer.legajo || "—"}</span>
          <span>·</span>
          <span>ID: {officer.id}</span>
          <Badge variant={enabled ? "success" : "secondary"}>
            {enabled ? "Vigente" : "Inactivo"}
          </Badge>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-3">
        <Section title="Datos del oficial">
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
              value={officer.status || (enabled ? "Activo" : "Inactivo")}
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

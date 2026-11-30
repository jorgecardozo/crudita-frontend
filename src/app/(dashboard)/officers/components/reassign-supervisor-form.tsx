"use client";

import { format } from "date-fns";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormField } from "@/components/shared/form-field";
import { FormPageLayout } from "@/components/shared/form-page-layout";
import { ReadonlyField } from "@/components/shared/readonly-field";
import { Button } from "@/components/ui/button";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { ROUTES } from "@/lib/routes";
import {
  ACTION_ASSIGN_SUPERVISOR,
  ACTION_CHANGE_SUPERVISOR,
} from "@/lib/ui-labels";
import { reassignSupervisorAction } from "../actions";

interface ReassignSupervisorFormProps {
  officerId: string;
  officerName: string;
  officerLegajo: string;
  currentSupervisorName: string;
  currentSupervisorStartDate: string | null;
  currentSupervisorId: string | null;
  supervisorOptions: ComboboxOption[];
}

export function ReassignSupervisorForm({
  officerId,
  officerName,
  officerLegajo,
  currentSupervisorName,
  currentSupervisorStartDate,
  currentSupervisorId,
  supervisorOptions,
}: ReassignSupervisorFormProps) {
  const router = useRouter();
  const [supervisorId, setSupervisorId] = useState(currentSupervisorId ?? "");
  const [effectiveDate, setEffectiveDate] = useState(
    format(new Date(), "yyyy-MM-dd"),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, setIsPending] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!supervisorId) {
      newErrors.supervisor = "Debe seleccionar un supervisor.";
    }
    if (!effectiveDate) {
      newErrors.effectiveDate = "La fecha efectiva es obligatoria.";
    }

    // Crudita Analysis: effective date must be strictly AFTER the current supervisor's start date
    if (effectiveDate && currentSupervisorStartDate) {
      const newDate = new Date(effectiveDate);
      const currentStart = new Date(currentSupervisorStartDate);
      if (newDate <= currentStart) {
        newErrors.effectiveDate = `La fecha efectiva debe ser posterior a la fecha del supervisor actual (${format(currentStart, "dd/MM/yyyy")}).`;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmitClick = () => {
    if (validate()) {
      setShowConfirm(true);
    }
  };

  const handleConfirm = async () => {
    setIsPending(true);
    try {
      const result = await reassignSupervisorAction(
        Number(officerId),
        Number(supervisorId),
        effectiveDate,
      );

      if (result.success) {
        toast.success(
          `Supervisor reasignado exitosamente para ${officerName}.`,
        );
        router.push(ROUTES.OFFICERS);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("Error inesperado al reasignar supervisor.");
    } finally {
      setIsPending(false);
      setShowConfirm(false);
    }
  };

  const selectedSupervisorLabel = supervisorOptions.find(
    (o) => o.value === supervisorId,
  )?.label;

  return (
    <FormPageLayout
      title={
        currentSupervisorId
          ? ACTION_CHANGE_SUPERVISOR
          : ACTION_ASSIGN_SUPERVISOR
      }
      description={`Oficial: ${officerName} (Legajo ${officerLegajo})`}
      backHref={ROUTES.OFFICERS}
    >
      <div className="grid gap-6 sm:grid-cols-2">
        {/* ── Readonly officer info ── */}
        <ReadonlyField label="Oficial" value={officerName} />
        <ReadonlyField label="Legajo" value={officerLegajo} />
        <ReadonlyField
          label="Supervisor Actual"
          value={currentSupervisorName}
        />
        <ReadonlyField
          label="Fecha Efectiva (Supervisor Actual)"
          value={
            currentSupervisorStartDate
              ? format(new Date(currentSupervisorStartDate), "dd/MM/yyyy")
              : "Sin asignación"
          }
        />

        {/* ── Editable fields ── */}
        <FormField
          label="Nuevo Supervisor"
          name="supervisorId"
          required
          error={errors.supervisor}
        >
          <Combobox
            options={supervisorOptions}
            value={supervisorId}
            onValueChange={setSupervisorId}
            placeholder="Seleccionar supervisor…"
            searchPlaceholder="Buscar supervisor…"
          />
        </FormField>

        <FormField
          label="Fecha Efectiva"
          name="effectiveDate"
          required
          error={errors.effectiveDate}
        >
          <Input
            id="effectiveDate"
            type="date"
            value={effectiveDate}
            onChange={(e) => setEffectiveDate(e.target.value)}
          />
        </FormField>
      </div>

      {/* ── Actions ── */}
      <div className="mt-8 flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(ROUTES.OFFICERS)}
        >
          Cancelar
        </Button>
        <Button
          type="button"
          onClick={handleSubmitClick}
          disabled={isPending || supervisorId === (currentSupervisorId ?? "")}
        >
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {currentSupervisorId
            ? ACTION_CHANGE_SUPERVISOR
            : ACTION_ASSIGN_SUPERVISOR}
        </Button>
      </div>

      {/* ── Confirmation dialog ── */}
      <ConfirmDialog
        open={showConfirm}
        onOpenChange={setShowConfirm}
        title="Confirmar Cambio de Supervisor"
        description={`¿Está seguro que desea asignar a "${selectedSupervisorLabel ?? "—"}" como nuevo supervisor de ${officerName} a partir del ${effectiveDate ? format(new Date(`${effectiveDate}T12:00:00`), "dd/MM/yyyy") : "—"}? El supervisor actual quedará con fecha fin ${effectiveDate ? format(new Date(new Date(`${effectiveDate}T12:00:00`).getTime() - 86400000), "dd/MM/yyyy") : "—"}.`}
        confirmLabel="Confirmar"
        onConfirm={handleConfirm}
        isPending={isPending}
      />
    </FormPageLayout>
  );
}

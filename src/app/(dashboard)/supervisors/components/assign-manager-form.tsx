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
import { ACTION_ASSIGN_MANAGER, ACTION_CHANGE_MANAGER } from "@/lib/ui-labels";
import { assignManagerToSupervisorAction } from "../actions";

interface AssignManagerFormProps {
  supervisorId: string;
  supervisorName: string;
  supervisorLegajo: string;
  currentManagerName: string;
  currentManagerStartDate: string | null;
  currentManagerId: string | null;
  managerOptions: ComboboxOption[];
}

export function AssignManagerForm({
  supervisorId,
  supervisorName,
  supervisorLegajo,
  currentManagerName,
  currentManagerStartDate,
  currentManagerId,
  managerOptions,
}: AssignManagerFormProps) {
  const router = useRouter();
  const [managerId, setManagerId] = useState(currentManagerId ?? "");
  const [startDate, setStartDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, setIsPending] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!managerId) {
      newErrors.manager = "Debe seleccionar un gerente.";
    }
    if (!startDate) {
      newErrors.startDate = "La fecha de inicio es obligatoria.";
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
      const result = await assignManagerToSupervisorAction(
        Number(managerId),
        Number(supervisorId),
        startDate,
      );

      if (result.success) {
        toast.success(`Gerente asignado exitosamente a ${supervisorName}.`);
        router.push(ROUTES.SUPERVISORS);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("Error inesperado al asignar gerente.");
    } finally {
      setIsPending(false);
      setShowConfirm(false);
    }
  };

  const selectedManagerLabel = managerOptions.find(
    (o) => o.value === managerId,
  )?.label;

  return (
    <FormPageLayout
      title={currentManagerId ? ACTION_CHANGE_MANAGER : ACTION_ASSIGN_MANAGER}
      description={`Supervisor: ${supervisorName} (Legajo ${supervisorLegajo})`}
      backHref={ROUTES.SUPERVISORS}
    >
      <div className="grid gap-6 sm:grid-cols-2">
        {/* ── Readonly supervisor info ── */}
        <ReadonlyField label="Supervisor" value={supervisorName} />
        <ReadonlyField label="Legajo" value={supervisorLegajo} />
        <ReadonlyField label="Gerente Actual" value={currentManagerName} />
        <ReadonlyField
          label="Fecha Inicio (Gerente Actual)"
          value={
            currentManagerStartDate
              ? format(new Date(currentManagerStartDate), "dd/MM/yyyy")
              : "Sin asignación"
          }
        />

        {/* ── Editable fields ── */}
        <FormField
          label="Nuevo Gerente"
          name="managerId"
          required
          error={errors.manager}
        >
          <Combobox
            options={managerOptions}
            value={managerId}
            onValueChange={setManagerId}
            placeholder="Seleccionar gerente…"
            searchPlaceholder="Buscar gerente…"
          />
        </FormField>

        <FormField
          label="Fecha de Inicio"
          name="startDate"
          required
          error={errors.startDate}
        >
          <Input
            id="startDate"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </FormField>
      </div>

      {/* ── Actions ── */}
      <div className="mt-8 flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(ROUTES.SUPERVISORS)}
        >
          Cancelar
        </Button>
        <Button
          type="button"
          onClick={handleSubmitClick}
          disabled={isPending || managerId === (currentManagerId ?? "")}
        >
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {currentManagerId ? ACTION_CHANGE_MANAGER : ACTION_ASSIGN_MANAGER}
        </Button>
      </div>

      {/* ── Confirmation dialog ── */}
      <ConfirmDialog
        open={showConfirm}
        onOpenChange={setShowConfirm}
        title="Confirmar Asignación de Gerente"
        description={`¿Está seguro que desea asignar a "${selectedManagerLabel ?? "—"}" como gerente de ${supervisorName} a partir del ${startDate ? format(new Date(`${startDate}T12:00:00`), "dd/MM/yyyy") : "—"}?`}
        confirmLabel="Confirmar"
        onConfirm={handleConfirm}
        isPending={isPending}
      />
    </FormPageLayout>
  );
}

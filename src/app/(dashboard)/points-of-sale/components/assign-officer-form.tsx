"use client";

import { format } from "date-fns";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/design-system/button";
import {
  Combobox,
  type ComboboxOption,
} from "@/components/design-system/combobox";
import { DatePicker } from "@/components/design-system/date-picker";
import { FormField } from "@/components/design-system/form-field";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ReadonlyField } from "@/components/shared/readonly-field";
import { ROUTES } from "@/lib/routes";
import { assignOfficerToPointOfSaleAction } from "../actions";

interface AssignOfficerFormProps {
  pointOfSaleId: number;
  pointOfSaleName: string;
  pointOfSaleCode: number;
  officerOptions: ComboboxOption[];
  /** Standalone /assign-officer page (both omitted) pushes back to the
   * list itself -- the same fallback ReassignSupervisorForm uses for its
   * own Sheet-vs-bare-page duality, just router.push to a fixed route
   * here instead of router.back(), matching this form's own pre-Sheet
   * behavior exactly. The Sheet usage (points-of-sale-panel.tsx) passes
   * both so it can close itself and refresh instead. */
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function AssignOfficerForm({
  pointOfSaleId,
  pointOfSaleName,
  pointOfSaleCode,
  officerOptions,
  onSuccess,
  onCancel,
}: AssignOfficerFormProps) {
  const router = useRouter();
  const [officerId, setOfficerId] = useState("");
  const [startDate, setStartDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, setIsPending] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!officerId) {
      newErrors.officer = "Debe seleccionar un oficial.";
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
      const result = await assignOfficerToPointOfSaleAction(
        Number(officerId),
        pointOfSaleId,
        startDate,
      );

      if (result.success) {
        toast.success(
          `Oficial asignado exitosamente al punto de venta "${pointOfSaleName}".`,
        );
        if (onSuccess) {
          onSuccess();
        } else {
          router.push(ROUTES.POINTS_OF_SALE);
          router.refresh();
        }
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("Error inesperado al asignar oficial.");
    } finally {
      setIsPending(false);
      setShowConfirm(false);
    }
  };

  const selectedOfficerLabel = officerOptions.find(
    (o) => o.value === officerId,
  )?.label;

  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2">
        {/* ── Readonly POS info ── */}
        <ReadonlyField label="Punto de Venta" value={pointOfSaleName} />
        <ReadonlyField label="Código" value={String(pointOfSaleCode)} />

        {/* ── Editable fields ── */}
        <FormField
          label="Oficial"
          name="officerId"
          required
          error={errors.officer}
        >
          <Combobox
            options={officerOptions}
            value={officerId}
            onValueChange={setOfficerId}
            placeholder="Seleccionar oficial…"
            searchPlaceholder="Buscar oficial…"
          />
        </FormField>

        <FormField
          label="Fecha de Inicio"
          name="startDate"
          required
          error={errors.startDate}
        >
          <DatePicker value={startDate} onValueChange={setStartDate} />
        </FormField>
      </div>

      {/* ── Actions ── */}
      <div className="mt-8 flex justify-end gap-3">
        <Button
          type="button"
          variant="secondary-outline"
          onClick={onCancel ?? (() => router.push(ROUTES.POINTS_OF_SALE))}
        >
          Cancelar
        </Button>
        <Button type="button" onClick={handleSubmitClick} loading={isPending}>
          Asignar
        </Button>
      </div>

      {/* ── Confirmation dialog ── */}
      <ConfirmDialog
        open={showConfirm}
        onOpenChange={setShowConfirm}
        title="Confirmar Asignación de Oficial"
        description={`¿Está seguro que desea asignar a "${selectedOfficerLabel ?? "—"}" como oficial del punto de venta "${pointOfSaleName}" (código ${pointOfSaleCode}) a partir del ${startDate ? format(new Date(`${startDate}T12:00:00`), "dd/MM/yyyy") : "—"}?`}
        confirmLabel="Confirmar"
        onConfirm={handleConfirm}
        isPending={isPending}
      />
    </>
  );
}

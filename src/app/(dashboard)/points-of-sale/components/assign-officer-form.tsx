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
import { assignOfficerToPointOfSaleAction } from "../actions";

interface AssignOfficerFormProps {
  pointOfSaleId: number;
  pointOfSaleName: string;
  pointOfSaleCode: number;
  officerOptions: ComboboxOption[];
}

export function AssignOfficerForm({
  pointOfSaleId,
  pointOfSaleName,
  pointOfSaleCode,
  officerOptions,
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
        router.push(ROUTES.POINTS_OF_SALE);
        router.refresh();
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
    <FormPageLayout
      title="Asignar Oficial"
      description={`Punto de Venta: ${pointOfSaleName} (Código ${pointOfSaleCode})`}
      backHref={ROUTES.POINTS_OF_SALE}
    >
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
          onClick={() => router.push(ROUTES.POINTS_OF_SALE)}
        >
          Cancelar
        </Button>
        <Button type="button" onClick={handleSubmitClick} disabled={isPending}>
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Asignar Oficial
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
    </FormPageLayout>
  );
}

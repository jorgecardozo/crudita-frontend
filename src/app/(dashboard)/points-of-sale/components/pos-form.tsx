
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FormPageLayout } from "@/components/shared/form-page-layout";
import { FormInput, FormField } from "@/components/shared/form-field";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  pointOfSaleFormSchema,
  type PointOfSaleFormValues,
} from "@/lib/schemas";
import { Loader2 } from "lucide-react";

interface PointOfSaleFormProps {
  defaultValues?: Partial<PointOfSaleFormValues>;
  officerOptions: ComboboxOption[];
  supervisorOptions: ComboboxOption[];
  mode?: "create" | "edit";
}

export function PointOfSaleForm({
  defaultValues,
  officerOptions,
  supervisorOptions,
  mode = "create",
}: PointOfSaleFormProps) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof PointOfSaleFormValues, string>>>({});
  const [officerId, setOfficerId] = useState(defaultValues?.officerId ?? "");
  const [supervisorId, setSupervisorId] = useState(defaultValues?.supervisorId ?? "");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrors({});

    const formData = new FormData(e.currentTarget);
    const raw: Record<string, string> = {
      channel: formData.get("channel") as string,
      prescriptorCode: formData.get("prescriptorCode") as string,
      cuit: formData.get("cuit") as string,
      group: formData.get("group") as string,
      businessName: formData.get("businessName") as string,
      province: formData.get("province") as string,
      city: formData.get("city") as string,
      zipCode: formData.get("zipCode") as string,
      vehicleType: formData.get("vehicleType") as string,
      brand: formData.get("brand") as string,
      brandDetail: (formData.get("brandDetail") as string) || "",
      officerId,
      supervisorId,
      expirationDate: (formData.get("expirationDate") as string) || "",
      status: (formData.get("status") as string) || "ACTIVE",
    };

    const result = pointOfSaleFormSchema.safeParse(raw);
    if (!result.success) {
      const fieldErrors: typeof errors = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0] as keyof PointOfSaleFormValues;
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setIsPending(true);
    try {
      // TODO: Replace with real server action → createPointOfSale / updatePointOfSale
      await new Promise((resolve) => setTimeout(resolve, 800));
      toast.success(
        mode === "create"
          ? "Punto de venta creado exitosamente"
          : "Punto de venta actualizado exitosamente",
      );
      router.push("/points-of-sale");
      router.refresh();
    } catch {
      toast.error("Ocurrió un error. Intente nuevamente.");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <FormPageLayout
      title={mode === "create" ? "Nuevo Punto de Venta" : "Editar Punto de Venta"}
      description={
        mode === "create"
          ? "Complete los datos para dar de alta un punto de venta."
          : "Modifique los datos del punto de venta."
      }
      backHref="/points-of-sale"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* ── Identity section ── */}
        <div>
          <h2 className="mb-3 text-lg font-semibold">Datos del Punto de Venta</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormInput
              label="Canal"
              name="channel"
              placeholder="Ej: Concesionario"
              defaultValue={defaultValues?.channel}
              error={errors.channel}
            />
            <FormInput
              label="Código Prescriptor"
              name="prescriptorCode"
              placeholder="Ej: PRE-001"
              defaultValue={defaultValues?.prescriptorCode}
              error={errors.prescriptorCode}
            />
            <FormInput
              label="CUIT"
              name="cuit"
              placeholder="30-12345678-9"
              defaultValue={defaultValues?.cuit}
              error={errors.cuit}
            />
            <FormInput
              label="Grupo"
              name="group"
              placeholder="Ej: Grupo A"
              defaultValue={defaultValues?.group}
              error={errors.group}
            />
            <FormInput
              label="Razón Social"
              name="businessName"
              placeholder="Ej: Automotores del Sur S.A."
              defaultValue={defaultValues?.businessName}
              error={errors.businessName}
              containerClassName="sm:col-span-2"
            />
          </div>
        </div>

        {/* ── Location section ── */}
        <div>
          <h2 className="mb-3 text-lg font-semibold">Ubicación</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormInput
              label="Provincia"
              name="province"
              placeholder="Ej: Buenos Aires"
              defaultValue={defaultValues?.province}
              error={errors.province}
            />
            <FormInput
              label="Ciudad"
              name="city"
              placeholder="Ej: La Plata"
              defaultValue={defaultValues?.city}
              error={errors.city}
            />
            <FormInput
              label="Código Postal"
              name="zipCode"
              placeholder="Ej: 1900"
              defaultValue={defaultValues?.zipCode}
              error={errors.zipCode}
            />
          </div>
        </div>

        {/* ── Vehicle section ── */}
        <div>
          <h2 className="mb-3 text-lg font-semibold">Vehículo</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormInput
              label="Tipo de Vehículo"
              name="vehicleType"
              placeholder="Ej: Automóvil"
              defaultValue={defaultValues?.vehicleType}
              error={errors.vehicleType}
            />
            <FormInput
              label="Marca"
              name="brand"
              placeholder="Ej: Toyota"
              defaultValue={defaultValues?.brand}
              error={errors.brand}
            />
            <FormInput
              label="Detalle de Marca"
              name="brandDetail"
              placeholder="Ej: Hilux, Corolla"
              defaultValue={defaultValues?.brandDetail}
              error={errors.brandDetail}
            />
          </div>
        </div>

        {/* ── Assignment section ── */}
        <div>
          <h2 className="mb-3 text-lg font-semibold">Asignación</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField label="Oficial" name="officerId" error={errors.officerId}>
              <Combobox
                options={officerOptions}
                value={officerId}
                onValueChange={setOfficerId}
                placeholder="Seleccionar oficial…"
                searchPlaceholder="Buscar oficial…"
              />
            </FormField>
            <FormField label="Supervisor" name="supervisorId" error={errors.supervisorId}>
              <Combobox
                options={supervisorOptions}
                value={supervisorId}
                onValueChange={setSupervisorId}
                placeholder="Seleccionar supervisor…"
                searchPlaceholder="Buscar supervisor…"
              />
            </FormField>
            <FormInput
              label="Fecha de Expiración"
              name="expirationDate"
              type="date"
              defaultValue={defaultValues?.expirationDate}
              error={errors.expirationDate}
            />
            {mode === "edit" && (
              <FormField label="Estado" name="status">
                <Select name="status" defaultValue={defaultValues?.status ?? "ACTIVE"}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Activo</SelectItem>
                    <SelectItem value="INACTIVE">Inactivo</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/points-of-sale")}
            disabled={isPending}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {mode === "create" ? "Crear Punto de Venta" : "Guardar Cambios"}
          </Button>
        </div>
      </form>
    </FormPageLayout>
  );
}





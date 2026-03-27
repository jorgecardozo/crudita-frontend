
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
  officerFormSchema,
  type OfficerFormValues,
} from "@/lib/schemas";
import { Loader2 } from "lucide-react";

interface OfficerFormProps {
  defaultValues?: Partial<OfficerFormValues>;
  supervisorOptions: ComboboxOption[];
  mode?: "create" | "edit";
}

export function OfficerForm({
  defaultValues,
  supervisorOptions,
  mode = "create",
}: OfficerFormProps) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof OfficerFormValues, string>>>({});
  const [supervisorId, setSupervisorId] = useState(defaultValues?.supervisorId ?? "");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrors({});

    const formData = new FormData(e.currentTarget);
    const raw: Record<string, string> = {
      fileNumber: formData.get("fileNumber") as string,
      lastName: formData.get("lastName") as string,
      firstName: formData.get("firstName") as string,
      supervisorId,
      effectiveDate: formData.get("effectiveDate") as string,
      status: (formData.get("status") as string) || "ACTIVE",
    };

    const result = officerFormSchema.safeParse(raw);
    if (!result.success) {
      const fieldErrors: typeof errors = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0] as keyof OfficerFormValues;
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setIsPending(true);
    try {
      // TODO: Replace with real server action → createOfficer / updateOfficer
      await new Promise((resolve) => setTimeout(resolve, 800));
      toast.success(
        mode === "create"
          ? "Oficial creado exitosamente"
          : "Oficial actualizado exitosamente",
      );
      router.push("/officers");
      router.refresh();
    } catch {
      toast.error("Ocurrió un error. Intente nuevamente.");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <FormPageLayout
      title={mode === "create" ? "Nuevo Oficial" : "Editar Oficial"}
      description={
        mode === "create"
          ? "Complete los datos para dar de alta un oficial."
          : "Modifique los datos del oficial."
      }
      backHref="/officers"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput
            label="Legajo"
            name="fileNumber"
            placeholder="Ej: 30001"
            defaultValue={defaultValues?.fileNumber}
            error={errors.fileNumber}
            disabled={mode === "edit"}
          />
          <FormInput
            label="Apellido/s"
            name="lastName"
            placeholder="Ej: Pérez"
            defaultValue={defaultValues?.lastName}
            error={errors.lastName}
          />
          <FormInput
            label="Nombre/s"
            name="firstName"
            placeholder="Ej: Lucía"
            defaultValue={defaultValues?.firstName}
            error={errors.firstName}
          />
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
            label="Fecha Efectiva"
            name="effectiveDate"
            type="date"
            defaultValue={defaultValues?.effectiveDate}
            error={errors.effectiveDate}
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

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/officers")}
            disabled={isPending}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {mode === "create" ? "Crear Oficial" : "Guardar Cambios"}
          </Button>
        </div>
      </form>
    </FormPageLayout>
  );
}





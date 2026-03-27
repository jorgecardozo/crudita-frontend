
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
  supervisorFormSchema,
  type SupervisorFormValues,
} from "@/lib/schemas";
import { Loader2 } from "lucide-react";

interface SupervisorFormProps {
  /** Pre-populated values when editing */
  defaultValues?: Partial<SupervisorFormValues>;
  /** Available managers for the combobox (fetched server-side) */
  managerOptions: ComboboxOption[];
  /** "create" or "edit" mode */
  mode?: "create" | "edit";
}

export function SupervisorForm({
  defaultValues,
  managerOptions,
  mode = "create",
}: SupervisorFormProps) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof SupervisorFormValues, string>>>({});
  const [managerId, setManagerId] = useState(defaultValues?.managerId ?? "");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrors({});

    const formData = new FormData(e.currentTarget);
    const raw: Record<string, string> = {
      fileNumber: formData.get("fileNumber") as string,
      lastName: formData.get("lastName") as string,
      firstName: formData.get("firstName") as string,
      managerId,
      status: (formData.get("status") as string) || "ACTIVE",
    };

    const result = supervisorFormSchema.safeParse(raw);
    if (!result.success) {
      const fieldErrors: typeof errors = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0] as keyof SupervisorFormValues;
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setIsPending(true);
    try {
      // TODO: Replace with real server action → createSupervisor / updateSupervisor
      await new Promise((resolve) => setTimeout(resolve, 800));
      toast.success(
        mode === "create"
          ? "Supervisor creado exitosamente"
          : "Supervisor actualizado exitosamente",
      );
      router.push("/supervisors");
      router.refresh();
    } catch {
      toast.error("Ocurrió un error. Intente nuevamente.");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <FormPageLayout
      title={mode === "create" ? "Nuevo Supervisor" : "Editar Supervisor"}
      description={
        mode === "create"
          ? "Complete los datos para dar de alta un supervisor."
          : "Modifique los datos del supervisor."
      }
      backHref="/supervisors"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput
            label="Legajo"
            name="fileNumber"
            placeholder="Ej: 20001"
            defaultValue={defaultValues?.fileNumber}
            error={errors.fileNumber}
            disabled={mode === "edit"}
          />
          <FormInput
            label="Apellido/s"
            name="lastName"
            placeholder="Ej: López"
            defaultValue={defaultValues?.lastName}
            error={errors.lastName}
          />
          <FormInput
            label="Nombre/s"
            name="firstName"
            placeholder="Ej: María"
            defaultValue={defaultValues?.firstName}
            error={errors.firstName}
          />
          <FormField label="Gerente" name="managerId" error={errors.managerId}>
            <Combobox
              options={managerOptions}
              value={managerId}
              onValueChange={setManagerId}
              placeholder="Seleccionar gerente…"
              searchPlaceholder="Buscar gerente…"
            />
          </FormField>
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
            onClick={() => router.push("/supervisors")}
            disabled={isPending}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {mode === "create" ? "Crear Supervisor" : "Guardar Cambios"}
          </Button>
        </div>
      </form>
    </FormPageLayout>
  );
}





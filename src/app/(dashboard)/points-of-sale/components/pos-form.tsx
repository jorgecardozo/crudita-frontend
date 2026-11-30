"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { FormField, FormInput } from "@/components/shared/form-field";
import { FormPageLayout } from "@/components/shared/form-page-layout";
import { Button } from "@/components/ui/button";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  type PointOfSaleFormValues,
  pointOfSaleFormSchema,
} from "@/lib/schemas";
import type { DocumentDto } from "@/lib/types";
import {
  LOCATION_EMPTY_MESSAGE,
  LOCATION_LOAD_ERROR,
  LOCATION_SEARCH_PLACEHOLDER,
  LOCATION_SELECT_PLACEHOLDER,
  POS_TYPE_COMERCIALIZADORA,
} from "@/lib/ui-labels";
import {
  createPointOfSaleAction,
  getLocalitiesForCombobox,
  updatePointOfSaleAction,
} from "../actions";
import {
  type PendingDocumentChanges,
  PosDocumentsSection,
} from "./pos-documents-section";

interface PointOfSaleFormProps {
  defaultValues?: Partial<PointOfSaleFormValues>;
  posId?: number;
  mode?: "create" | "edit";
  groupOptions: ComboboxOption[];
  allianceOptions: ComboboxOption[];
  provinceOptions?: ComboboxOption[];
  localityOptions?: ComboboxOption[];
  /** Documents already attached — only relevant in "edit" mode. */
  documents?: DocumentDto[];
  /**
   * AppConfig FrontFeatureFlags -> allowMultiplePosDocuments.
   * Forwarded to PosDocumentsSection.
   */
  allowMultipleDocuments?: boolean;
}

export function PointOfSaleForm({
  defaultValues,
  posId,
  mode = "create",
  groupOptions,
  allianceOptions,
  provinceOptions = [],
  localityOptions = [],
  documents,
  allowMultipleDocuments = false,
}: PointOfSaleFormProps) {
  const router = useRouter();
  const {
    control,
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<
    z.input<typeof pointOfSaleFormSchema>,
    unknown,
    PointOfSaleFormValues
  >({
    defaultValues,
    mode: "onBlur",
    reValidateMode: "onChange",
    resolver: zodResolver(pointOfSaleFormSchema),
  });
  const provinceId = watch("contactInformation.provinceId");
  const localityId = watch("contactInformation.localityId");
  const [availableLocalities, setAvailableLocalities] =
    useState<ComboboxOption[]>(localityOptions);
  const [isLoadingLocalities, setIsLoadingLocalities] = useState(false);
  const localityIdRef = useRef(localityId);
  const localityOptionsRef = useRef(localityOptions);
  const initialLocalitiesRef = useRef(localityOptions.length > 0);

  useEffect(() => {
    if (initialLocalitiesRef.current) {
      initialLocalitiesRef.current = false;
      return;
    }
    if (!provinceId) {
      setAvailableLocalities([]);
      localityIdRef.current = "";
      setValue("contactInformation.localityId", "", {
        shouldDirty: true,
        shouldValidate: true,
      });
      return;
    }

    let cancelled = false;
    setIsLoadingLocalities(true);
    getLocalitiesForCombobox(Number(provinceId)).then((result) => {
      if (cancelled) return;
      if (result.success) {
        setAvailableLocalities(
          mergeOptions(result.data, localityOptionsRef.current),
        );
        if (
          localityIdRef.current &&
          !mergeOptions(result.data, localityOptionsRef.current).some(
            (option) => option.value === localityIdRef.current,
          )
        ) {
          localityIdRef.current = "";
          setValue("contactInformation.localityId", "", {
            shouldDirty: true,
            shouldValidate: true,
          });
        }
      } else {
        setAvailableLocalities([]);
        localityIdRef.current = "";
        setValue("contactInformation.localityId", "", {
          shouldDirty: true,
          shouldValidate: true,
        });
        toast.error(LOCATION_LOAD_ERROR);
      }
      setIsLoadingLocalities(false);
    });

    return () => {
      cancelled = true;
    };
  }, [provinceId, setValue]);

  // Document changes are staged locally in PosDocumentsSection and applied
  // together with the form on submit. In create mode they're uploaded via
  // /points-of-sale/{id}/documents inside createPointOfSaleAction, once the
  // point of sale exists (there's no id to upload against before that).
  const [pendingDocs, setPendingDocs] = useState<PendingDocumentChanges>({
    deleteIds: [],
    newFiles: [],
  });

  const onSubmit = async (values: PointOfSaleFormValues) => {
    try {
      const actionResult =
        mode === "create"
          ? await createPointOfSaleAction(values, pendingDocs.newFiles)
          : posId !== undefined
            ? await updatePointOfSaleAction(posId, values, pendingDocs)
            : {
                success: false as const,
                error: "ID de punto de venta requerido.",
              };

      if (!actionResult.success) {
        toast.error(actionResult.error);
        return;
      }

      toast.success(
        mode === "create"
          ? "Punto de venta creado exitosamente"
          : "Punto de venta actualizado exitosamente",
      );
      router.push("/points-of-sale");
      router.refresh();
    } catch {
      toast.error("Ocurrió un error. Intente nuevamente.");
    }
  };

  return (
    <FormPageLayout
      title={
        mode === "create" ? "Nuevo Punto de Venta" : "Editar Punto de Venta"
      }
      description={
        mode === "create"
          ? "Complete los datos para dar de alta un punto de venta."
          : "Modifique los datos del punto de venta."
      }
      backHref="/points-of-sale"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* ── Identity section ── */}
        <div>
          <h2 className="mb-3 text-lg font-semibold">
            Datos del Punto de Venta
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormInput
              label="Código Prescriptor"
              {...register("code")}
              name="code"
              placeholder="Ej: 12345"
              required
              error={errors.code?.message}
              inputMode="numeric"
            />
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <FormField
                  label="Tipo"
                  name="type"
                  required
                  error={errors.type?.message}
                >
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger onBlur={field.onBlur}>
                      <SelectValue placeholder="Seleccionar tipo…" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TERMINAL">Terminal</SelectItem>
                      <SelectItem value="SUCURSAL">Sucursal</SelectItem>
                      <SelectItem value="CONCESIONARIO">
                        Concesionario
                      </SelectItem>
                      <SelectItem value="COMERCIALIZADORA">
                        {POS_TYPE_COMERCIALIZADORA}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>
              )}
            />
            <FormInput
              label="CUIT"
              {...register("cuit")}
              name="cuit"
              placeholder="Ej: 30-12345678-9 o 30123456789"
              required
              error={errors.cuit?.message}
            />
            <Controller
              name="groupId"
              control={control}
              render={({ field }) => (
                <FormField
                  label="Grupo"
                  name="groupId"
                  required
                  error={errors.groupId?.message}
                >
                  <Combobox
                    options={groupOptions}
                    value={field.value}
                    onValueChange={field.onChange}
                    placeholder="Seleccionar grupo…"
                    searchPlaceholder="Buscar grupo…"
                    emptyMessage="No se encontraron grupos."
                  />
                </FormField>
              )}
            />
            <FormInput
              label="Razón Social"
              {...register("businessName")}
              name="businessName"
              placeholder="Ej: Automotores del Sur S.A."
              required
              error={errors.businessName?.message}
              containerClassName="sm:col-span-2"
            />
            <FormInput
              label="Unidad de Negocio"
              {...register("businessUnit")}
              name="businessUnit"
              placeholder="Ej: Retail"
              required
              error={errors.businessUnit?.message}
            />
            <Controller
              name="vehicleKind"
              control={control}
              render={({ field }) => (
                <FormField
                  label="Tipo de Vehículo"
                  name="vehicleKind"
                  required
                  error={errors.vehicleKind?.message}
                >
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger onBlur={field.onBlur}>
                      <SelectValue placeholder="Seleccionar…" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="AUTOS">Autos</SelectItem>
                      <SelectItem value="MOTOS">Motos</SelectItem>
                      <SelectItem value="LIVIANOS">Livianos</SelectItem>
                      <SelectItem value="PESADOS">Pesados</SelectItem>
                      <SelectItem value="PESADOS_AGRO">Pesados Agro</SelectItem>
                      <SelectItem value="AGRO">Agro</SelectItem>
                      <SelectItem value="SUCURSAL">Sucursal</SelectItem>
                      <SelectItem value="OTROS">Otros</SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>
              )}
            />
            <Controller
              name="allianceId"
              control={control}
              render={({ field }) => (
                <FormField
                  label="Alianza (Opcional)"
                  name="allianceId"
                  error={errors.allianceId?.message}
                >
                  <Combobox
                    options={allianceOptions}
                    value={field.value ?? ""}
                    onValueChange={field.onChange}
                    placeholder="Seleccionar alianza…"
                    searchPlaceholder="Buscar alianza…"
                    emptyMessage="No se encontraron alianzas."
                  />
                </FormField>
              )}
            />
          </div>
        </div>

        {/* ── Flags section ── */}
        <div>
          <h2 className="mb-3 text-lg font-semibold">Características</h2>
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                {...register("isMkp")}
                className="rounded"
              />
              <span className="text-sm">MKP</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                {...register("isVivere")}
                className="rounded"
              />
              <span className="text-sm">Vivere</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                {...register("isKaizen")}
                className="rounded"
              />
              <span className="text-sm">Kaizen</span>
            </label>
          </div>
        </div>

        {/* ── Contact Information section ── */}
        <div>
          <h2 className="mb-3 text-lg font-semibold">
            Información de Contacto
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Controller
              name="contactInformation.provinceId"
              control={control}
              render={({ field }) => (
                <FormField
                  label="Provincia"
                  name="provinceId"
                  required
                  error={errors.contactInformation?.provinceId?.message}
                >
                  <Combobox
                    options={provinceOptions}
                    value={field.value}
                    onValueChange={(value) => {
                      field.onChange(value);
                      localityOptionsRef.current = [];
                      localityIdRef.current = "";
                      setValue("contactInformation.localityId", "", {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                      setAvailableLocalities([]);
                    }}
                    placeholder={LOCATION_SELECT_PLACEHOLDER}
                    searchPlaceholder={LOCATION_SEARCH_PLACEHOLDER}
                    emptyMessage={LOCATION_EMPTY_MESSAGE}
                  />
                </FormField>
              )}
            />
            <Controller
              name="contactInformation.localityId"
              control={control}
              render={({ field }) => (
                <FormField
                  label="Localidad"
                  name="localityId"
                  required
                  error={errors.contactInformation?.localityId?.message}
                >
                  <Combobox
                    options={availableLocalities}
                    value={field.value}
                    onValueChange={(value) => {
                      localityIdRef.current = value;
                      field.onChange(value);
                    }}
                    disabled={!provinceId || isLoadingLocalities}
                    placeholder={LOCATION_SELECT_PLACEHOLDER}
                    searchPlaceholder={LOCATION_SEARCH_PLACEHOLDER}
                    emptyMessage={LOCATION_EMPTY_MESSAGE}
                  />
                </FormField>
              )}
            />
            <FormInput
              label="Dirección"
              {...register("contactInformation.address")}
              name="address"
              placeholder="Ej: Av. Siempre Viva 742"
              required
              error={errors.contactInformation?.address?.message}
            />
            <FormInput
              label="Código de Área"
              {...register("contactInformation.areaCode")}
              name="areaCode"
              placeholder="Ej: 011"
              required
              error={errors.contactInformation?.areaCode?.message}
            />
            <FormInput
              label="Teléfono"
              {...register("contactInformation.phone")}
              name="phone"
              placeholder="Ej: 4123-4567"
              required
              error={errors.contactInformation?.phone?.message}
            />
            <FormInput
              label="Código Postal"
              {...register("contactInformation.zipCode")}
              name="zipCode"
              placeholder="Ej: 1900"
              required
              error={errors.contactInformation?.zipCode?.message}
            />
            <FormInput
              label="Nombre de Contacto"
              {...register("contactInformation.contactName")}
              name="contactName"
              placeholder="Ej: Juan Pérez"
              required
              error={errors.contactInformation?.contactName?.message}
            />
            <FormInput
              label="Email de Contacto"
              {...register("contactInformation.contactEmail")}
              name="contactEmail"
              type="email"
              required
              placeholder="Ej: contacto@ejemplo.com"
              error={errors.contactInformation?.contactEmail?.message}
              containerClassName="sm:col-span-2"
            />
          </div>
        </div>

        {/* ── Document section — staged locally and uploaded on submit via ── */}
        {/* /points-of-sale/{id}/documents (create uploads run after the POS ── */}
        {/* exists, since the endpoint needs its id) ── */}
        <PosDocumentsSection
          initialDocuments={documents ?? []}
          allowMultipleDocuments={allowMultipleDocuments}
          onDocumentsChange={setPendingDocs}
        />

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/points-of-sale")}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {mode === "create" ? "Crear Punto de Venta" : "Guardar Cambios"}
          </Button>
        </div>
      </form>
    </FormPageLayout>
  );
}

function mergeOptions(
  options: ComboboxOption[],
  fallbackOptions: ComboboxOption[],
) {
  return [
    ...fallbackOptions.filter(
      (fallback) => !options.some((option) => option.value === fallback.value),
    ),
    ...options,
  ];
}

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/design-system/button";
import { Checkbox } from "@/components/design-system/checkbox";
import {
  Combobox,
  type ComboboxOption,
} from "@/components/design-system/combobox";
import { FormField, FormInput } from "@/components/design-system/form-field";
import { ScrollArea } from "@/components/design-system/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/design-system/select";
import { Typography } from "@/components/design-system/typography";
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
  /** Called after a successful create/update -- this form no longer owns
   * navigation (it renders inside PointsOfSalePanel's side Sheet now, not
   * its own page), so the caller decides what "done" means: close the
   * Sheet and refresh the table. */
  onSuccess?: () => void;
  /** Called from the Cancel button -- same reasoning as onSuccess. */
  onCancel?: () => void;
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
  onSuccess,
  onCancel,
}: PointOfSaleFormProps) {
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
  // Compares against the PREVIOUS provinceId, not "is this the first
  // effect call": a plain run-once ref flag looks right but doesn't
  // survive React 19's dev-only StrictMode double-invoking effects on
  // mount -- the first synthetic call consumes the flag, so the second
  // one ran unguarded. Only gates the "!provinceId" branch below though:
  // in edit mode provinceId is already set at mount, and the fetch branch
  // must still run unconditionally there to populate the current
  // locality's label (it's already safe to re-run -- it only clears
  // localityId when the fetched options don't actually contain it).
  const prevProvinceIdRef = useRef(provinceId);

  useEffect(() => {
    const provinceChanged = provinceId !== prevProvinceIdRef.current;
    prevProvinceIdRef.current = provinceId;

    if (!provinceId) {
      // Nothing to clear on mount if the field started empty (create
      // mode) -- force-validating it before the user touched anything is
      // what produced "La localidad es obligatoria" on open.
      if (!provinceChanged) return;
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
      onSuccess?.();
    } catch {
      toast.error("Ocurrió un error. Intente nuevamente.");
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex h-full flex-col overflow-hidden"
    >
      {/* Everything except the action row scrolls in here -- Cancelar/
          Guardar sit in their own shrink-0 row below, outside this
          overflow-y-auto, so they stay visible without scrolling all the
          way down a long form (Datos + Características + Contacto +
          Documentos easily runs past one screen). */}
      <ScrollArea className="space-y-6">
        {/* ── Identity section ── */}
        <div>
          <Typography variant="h3" className="mb-3">
            Datos del Punto de Venta
          </Typography>
          <div className="grid gap-4 @sm:grid-cols-2 @lg:grid-cols-3">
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
          <Typography variant="h3" className="mb-3">
            Características
          </Typography>
          <div className="flex flex-wrap gap-6">
            <label
              htmlFor="isMkp"
              className="flex cursor-pointer items-center gap-2"
            >
              <Controller
                name="isMkp"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="isMkp"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    onBlur={field.onBlur}
                  />
                )}
              />
              <Typography variant="body1" component="span">
                MKP
              </Typography>
            </label>
            <label
              htmlFor="isVivere"
              className="flex cursor-pointer items-center gap-2"
            >
              <Controller
                name="isVivere"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="isVivere"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    onBlur={field.onBlur}
                  />
                )}
              />
              <Typography variant="body1" component="span">
                Vivere
              </Typography>
            </label>
            <label
              htmlFor="isKaizen"
              className="flex cursor-pointer items-center gap-2"
            >
              <Controller
                name="isKaizen"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="isKaizen"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    onBlur={field.onBlur}
                  />
                )}
              />
              <Typography variant="body1" component="span">
                Kaizen
              </Typography>
            </label>
          </div>
        </div>

        {/* ── Contact Information section ── */}
        <div>
          <Typography variant="h3" className="mb-3">
            Información de Contacto
          </Typography>
          <div className="grid gap-4 @sm:grid-cols-2 @lg:grid-cols-3">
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
                      setValue("contactInformation.localityId", value, {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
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
      </ScrollArea>

      <div className="flex shrink-0 justify-end gap-3 border-t bg-background pt-4">
        <Button
          type="button"
          variant="secondary-outline"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancelar
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {mode === "create" ? "Crear" : "Guardar"}
        </Button>
      </div>
    </form>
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

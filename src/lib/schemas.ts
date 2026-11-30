import { z } from "zod/v4";

// ── Assignment (shared across supervisor↔️officer, manager↔️supervisor, officer↔️POS) ──

export const assignmentFormSchema = z.object({
  id: z.string().min(1, "Debe seleccionar una opción"),
  startDate: z.string().min(1, "La fecha de inicio es obligatoria"),
  endDate: z.string().optional(),
});

export type AssignmentFormValues = z.infer<typeof assignmentFormSchema>;

// ── Supervisor (assignment of manager) ──

export const supervisorAssignManagerSchema = z.object({
  managerId: z.string().min(1, "Debe seleccionar un gerente"),
  startDate: z.string().min(1, "La fecha de inicio es obligatoria"),
  endDate: z.string().optional(),
});

export type SupervisorAssignManagerValues = z.infer<
  typeof supervisorAssignManagerSchema
>;

// ── Officer (assignment of supervisor) ──

export const officerAssignSupervisorSchema = z.object({
  supervisorId: z.string().min(1, "Debe seleccionar un supervisor"),
  effectiveDate: z.string().min(1, "La fecha efectiva es obligatoria"),
});

export type OfficerAssignSupervisorValues = z.infer<
  typeof officerAssignSupervisorSchema
>;

// ── Point of Sale ──

export const contactInformationSchema = z.object({
  provinceId: z.string().min(1, "La provincia es obligatoria"),
  localityId: z.string().min(1, "La localidad es obligatoria"),
  address: z.string().min(1, "La dirección es obligatoria"),
  phone: z.string().min(1, "El teléfono es obligatorio"),
  contactName: z.string().min(1, "El nombre de contacto es obligatorio"),
  contactEmail: z
    .string()
    .min(1, "El email de contacto es obligatorio")
    .email("El formato de email es inválido"),
  zipCode: z.string().min(1, "El código postal es obligatorio"),
  areaCode: z.string().min(1, "El código de área es obligatorio"),
});

export type ContactInformationFormValues = z.infer<
  typeof contactInformationSchema
>;

export const pointOfSaleFormSchema = z.object({
  // ── Mandatory fields ──
  code: z
    .string()
    .min(1, "El código de prescriptor es obligatorio")
    .regex(/^\d+$/, "El código debe ser numérico (ej: 12345)"),
  type: z.enum(["TERMINAL", "SUCURSAL", "CONCESIONARIO", "COMERCIALIZADORA"], {
    error: "Debe seleccionar un tipo",
  }),
  cuit: z
    .string()
    .min(1, "El CUIT es obligatorio")
    .regex(
      /^(\d{2}-\d{8}-\d|\d{11})$/,
      "Formato de CUIT inválido (ej: 30-12345678-9 o 30123456789)",
    ),
  businessName: z
    .string()
    .min(1, "La razón social es obligatoria")
    .max(200, "La razón social no puede exceder 200 caracteres"),
  groupId: z.string().min(1, "Debe seleccionar un grupo"),
  allianceId: z.string().optional(),
  businessUnit: z.string().min(1, "La unidad de negocio es obligatoria"),
  vehicleKind: z.enum(
    [
      "AGRO",
      "AUTOS",
      "LIVIANOS",
      "MOTOS",
      "PESADOS",
      "PESADOS_AGRO",
      "SUCURSAL",
      "OTROS",
    ],
    { error: "Debe seleccionar un tipo de vehículo" },
  ),
  contactInformation: contactInformationSchema,
  // ── Optional fields ──
  isMkp: z.boolean().default(false),
  isVivere: z.boolean().default(false),
  isKaizen: z.boolean().default(false),
});

export type PointOfSaleFormValues = z.infer<typeof pointOfSaleFormSchema>;

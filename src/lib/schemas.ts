
import { z } from "zod/v4";

// ── Supervisor ──

export const supervisorFormSchema = z.object({
  fileNumber: z
    .string()
    .min(1, "El legajo es obligatorio")
    .max(10, "El legajo no puede exceder 10 caracteres"),
  lastName: z
    .string()
    .min(1, "El apellido es obligatorio")
    .max(100, "El apellido no puede exceder 100 caracteres"),
  firstName: z
    .string()
    .min(1, "El nombre es obligatorio")
    .max(100, "El nombre no puede exceder 100 caracteres"),
  managerId: z
    .string()
    .min(1, "Debe seleccionar un gerente"),
  status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
});

export type SupervisorFormValues = z.infer<typeof supervisorFormSchema>;

// ── Officer ──

export const officerFormSchema = z.object({
  fileNumber: z
    .string()
    .min(1, "El legajo es obligatorio")
    .max(10, "El legajo no puede exceder 10 caracteres"),
  lastName: z
    .string()
    .min(1, "El apellido es obligatorio")
    .max(100, "El apellido no puede exceder 100 caracteres"),
  firstName: z
    .string()
    .min(1, "El nombre es obligatorio")
    .max(100, "El nombre no puede exceder 100 caracteres"),
  supervisorId: z
    .string()
    .min(1, "Debe seleccionar un supervisor"),
  effectiveDate: z
    .string()
    .min(1, "La fecha efectiva es obligatoria"),
  status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
});

export type OfficerFormValues = z.infer<typeof officerFormSchema>;

// ── Point of Sale ──

export const pointOfSaleFormSchema = z.object({
  channel: z.string().min(1, "El canal es obligatorio"),
  prescriptorCode: z.string().min(1, "El código de prescriptor es obligatorio"),
  cuit: z
    .string()
    .min(1, "El CUIT es obligatorio")
    .regex(/^\d{2}-\d{8}-\d$/, "Formato de CUIT inválido (ej: 30-12345678-9)"),
  group: z.string().min(1, "El grupo es obligatorio"),
  businessName: z
    .string()
    .min(1, "La razón social es obligatoria")
    .max(200, "La razón social no puede exceder 200 caracteres"),
  province: z.string().min(1, "La provincia es obligatoria"),
  city: z.string().min(1, "La ciudad es obligatoria"),
  zipCode: z.string().min(1, "El código postal es obligatorio"),
  vehicleType: z.string().min(1, "El tipo de vehículo es obligatorio"),
  brand: z.string().min(1, "La marca es obligatoria"),
  brandDetail: z.string().optional(),
  officerId: z.string().optional(),
  supervisorId: z.string().optional(),
  expirationDate: z.string().optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
});

export type PointOfSaleFormValues = z.infer<typeof pointOfSaleFormSchema>;





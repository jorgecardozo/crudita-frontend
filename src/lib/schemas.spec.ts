import { describe, expect, it } from "vitest";
import { pointOfSaleFormSchema } from "./schemas";

const validPos = {
  code: "12345",
  type: "TERMINAL" as const,
  cuit: "30123456789",
  businessName: "Automotores del Sur S.A.",
  groupId: "1",
  businessUnit: "Retail",
  vehicleKind: "AGRO" as const,
  contactInformation: {
    provinceId: "1",
    localityId: "2",
    address: "Av. Siempre Viva 742",
    phone: "4123-4567",
    contactName: "Juan Pérez",
    contactEmail: "contacto@ejemplo.com",
    zipCode: "1900",
    areaCode: "011",
  },
};

describe("pointOfSaleFormSchema", () => {
  it("accepts a fully populated payload", () => {
    const result = pointOfSaleFormSchema.safeParse(validPos);
    expect(result.success).toBe(true);
  });

  // The backend's PointOfSaleRequest schema marks business_unit, vehicle_kind
  // and contact_information (with all its sub-fields) as required.
  // group_id is enforced by this form schema too, though the backend itself
  // treats it as optional.
  it.each(["groupId", "businessUnit", "vehicleKind"] as const)(
    "rejects when %s is missing",
    (field) => {
      const rest: Record<string, unknown> = { ...validPos };
      delete rest[field];
      const result = pointOfSaleFormSchema.safeParse(rest);
      expect(result.success).toBe(false);
    },
  );

  it("rejects when contactInformation is missing entirely", () => {
    const rest: Record<string, unknown> = { ...validPos };
    delete rest.contactInformation;
    const result = pointOfSaleFormSchema.safeParse(rest);
    expect(result.success).toBe(false);
  });

  it.each([
    "provinceId",
    "localityId",
    "address",
    "phone",
    "contactName",
    "contactEmail",
    "zipCode",
    "areaCode",
  ] as const)("rejects when contactInformation.%s is missing", (field) => {
    const restContact: Record<string, unknown> = {
      ...validPos.contactInformation,
    };
    delete restContact[field];
    const result = pointOfSaleFormSchema.safeParse({
      ...validPos,
      contactInformation: restContact,
    });
    expect(result.success).toBe(false);
  });
});

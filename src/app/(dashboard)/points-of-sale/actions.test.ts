import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-error";
import type { PointOfSaleFormValues } from "@/lib/schemas";
import {
  fetchLocalitiesByProvince,
  fetchProvinces,
} from "./_services/location.service";
import {
  createPointOfSale,
  deleteDocument,
  uploadDocument,
} from "./_services/pos.service";
import {
  createPointOfSaleAction,
  deleteDocumentAction,
  getLocalitiesForCombobox,
  getProvincesForCombobox,
  uploadDocumentAction,
} from "./actions";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  updateTag: vi.fn(),
}));

vi.mock("./_services/location.service", () => ({
  fetchLocalitiesByProvince: vi.fn(),
  fetchProvinces: vi.fn(),
}));

vi.mock("./_services/pos.service", () => ({
  uploadDocument: vi.fn(),
  deleteDocument: vi.fn(),
  createPointOfSale: vi.fn(),
}));

const mockedUploadDocument = uploadDocument as ReturnType<typeof vi.fn>;
const mockedDeleteDocument = deleteDocument as ReturnType<typeof vi.fn>;
const mockedCreatePointOfSale = createPointOfSale as ReturnType<typeof vi.fn>;
const mockedFetchLocalities = fetchLocalitiesByProvince as ReturnType<
  typeof vi.fn
>;
const mockedFetchProvinces = fetchProvinces as ReturnType<typeof vi.fn>;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("location catalog actions", () => {
  it("maps province catalog entries to combobox options", async () => {
    mockedFetchProvinces.mockResolvedValue([{ id: 1, name: "Buenos Aires" }]);

    await expect(getProvincesForCombobox()).resolves.toEqual({
      success: true,
      data: [{ label: "Buenos Aires", value: "1" }],
    });
  });

  it("returns an empty locality catalog without changing its shape", async () => {
    mockedFetchLocalities.mockResolvedValue([]);

    await expect(getLocalitiesForCombobox(1)).resolves.toEqual({
      success: true,
      data: [],
    });
  });
});

describe("uploadDocumentAction", () => {
  it("returns the uploaded document on success", async () => {
    const document = {
      id: 1,
      point_of_sale_id: 42,
      file_path: "docs/comprobante.pdf",
      created_at: "2026-09-30T00:00:00.000Z",
      created_by: "jdoe",
    };
    mockedUploadDocument.mockResolvedValue(document);

    const file = new File(["contenido"], "comprobante.pdf", {
      type: "application/pdf",
    });
    const result = await uploadDocumentAction(42, file);

    expect(result).toEqual({ success: true, data: document });
    expect(mockedUploadDocument).toHaveBeenCalledWith(42, file);
  });

  it("returns a friendly error when uploadDocument throws an ApiError", async () => {
    mockedUploadDocument.mockRejectedValue(
      new ApiError("Archivo demasiado grande", 400),
    );

    const file = new File(["contenido"], "comprobante.pdf", {
      type: "application/pdf",
    });
    const result = await uploadDocumentAction(42, file);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe("Archivo demasiado grande");
    }
  });
});

describe("deleteDocumentAction", () => {
  it("returns success after deleting the document", async () => {
    mockedDeleteDocument.mockResolvedValue(undefined);

    const result = await deleteDocumentAction(7, 42);

    expect(result).toEqual({ success: true, data: undefined });
    // Action takes (documentId, pointOfSaleId); the service takes
    // (pointOfSaleId, documentId) — the action swaps the order.
    expect(mockedDeleteDocument).toHaveBeenCalledWith(42, 7);
  });

  it("returns a friendly error when deleteDocument fails", async () => {
    mockedDeleteDocument.mockRejectedValue(new ApiError("No encontrado", 404));

    const result = await deleteDocumentAction(7, 42);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe("El recurso solicitado no fue encontrado.");
    }
  });
});

describe("createPointOfSaleAction", () => {
  const validValues: PointOfSaleFormValues = {
    code: "3526",
    type: "CONCESIONARIO",
    cuit: "20201592810",
    businessName: "MORAN NORBERTO ESTEBAN Suc SALTA",
    groupId: "1",
    businessUnit: "Retail",
    vehicleKind: "AUTOS",
    isMkp: false,
    isVivere: false,
    isKaizen: false,
    contactInformation: {
      provinceId: "1",
      localityId: "2",
      address: "BALCARCE 179",
      phone: "4123-4567",
      contactName: "Juan Pérez",
      contactEmail: "contacto@ejemplo.com",
      zipCode: "4400",
      areaCode: "011",
    },
  };

  it("uploads the picked files through uploadDocument after creating", async () => {
    mockedCreatePointOfSale.mockResolvedValue({ id: 1 });
    mockedUploadDocument.mockResolvedValue({ id: 9 });
    const file = new File(["contenido"], "comprobante.pdf", {
      type: "application/pdf",
    });

    const result = await createPointOfSaleAction(validValues, [file]);

    expect(result.success).toBe(true);
    expect(mockedCreatePointOfSale).toHaveBeenCalledWith(
      expect.objectContaining({
        business_name: validValues.businessName,
        type: "CONCESIONARIO",
        contact_information: expect.objectContaining({
          province_id: 1,
          locality_id: 2,
        }),
      }),
    );
    expect(mockedUploadDocument).toHaveBeenCalledWith(1, file);
  });

  it("maps Comercializadora to the request type", async () => {
    mockedCreatePointOfSale.mockResolvedValue({ id: 1 });

    await createPointOfSaleAction({ ...validValues, type: "COMERCIALIZADORA" });

    expect(mockedCreatePointOfSale).toHaveBeenCalledWith(
      expect.objectContaining({ type: "COMERCIALIZADORA" }),
    );
  });

  it("creates a point of sale without a file when none is provided", async () => {
    mockedCreatePointOfSale.mockResolvedValue({ id: 1 });

    const result = await createPointOfSaleAction(validValues);

    expect(result.success).toBe(true);
    expect(mockedCreatePointOfSale).toHaveBeenCalledWith(
      expect.objectContaining({ business_name: validValues.businessName }),
    );
    expect(mockedUploadDocument).not.toHaveBeenCalled();
  });
});

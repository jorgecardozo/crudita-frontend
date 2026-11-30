import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiClient, apiClientMultipart } from "@/lib/api-client";
import type { PointOfSaleRequest } from "@/lib/types";
import {
  createPointOfSale,
  fetchPointOfSaleById,
  fetchPosDocumentsOrEmpty,
  fetchPosOfficersOrEmpty,
  uploadDocument,
} from "./pos.service";

vi.mock("@/lib/api-client", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    apiClient: vi.fn(),
    apiClientWithHeaders: vi.fn(),
    apiClientMultipart: vi.fn(),
  };
});

const mockedApiClient = apiClient as ReturnType<typeof vi.fn>;
const mockedApiClientMultipart = apiClientMultipart as ReturnType<typeof vi.fn>;

afterEach(() => {
  vi.restoreAllMocks();
});

const body: PointOfSaleRequest = {
  code: 3526,
  type: "CONCESIONARIO",
  cuit: "20201592810",
  business_name: "MORAN NORBERTO ESTEBAN Suc SALTA",
  business_unit: "Retail",
  vehicle_kind: "AUTOS",
  active: true,
  contact_information: {
    province_id: 1,
    locality_id: 2,
    address: "BALCARCE 179",
    phone: "4123-4567",
    contact_name: "Juan Pérez",
    contact_email: "contacto@ejemplo.com",
    zip_code: "4400",
    area_code: "011",
  },
};

describe("createPointOfSale", () => {
  it("sends a JSON POST to /points-of-sale with the request body", async () => {
    mockedApiClient.mockResolvedValue({ id: 1 });

    await createPointOfSale(body);

    expect(mockedApiClient).toHaveBeenCalledTimes(1);
    expect(mockedApiClient).toHaveBeenCalledWith("/points-of-sale", {
      method: "POST",
      body,
    });
  });
});

describe("uploadDocument", () => {
  it("sends a multipart request with the file part to the documents endpoint", async () => {
    mockedApiClientMultipart.mockResolvedValue({ id: 7 });
    const file = new File(["contenido"], "comprobante.pdf", {
      type: "application/pdf",
    });

    await uploadDocument(42, file);

    expect(mockedApiClientMultipart).toHaveBeenCalledTimes(1);
    const [endpoint, formData] = mockedApiClientMultipart.mock.calls[0];
    expect(endpoint).toBe("/points-of-sale/42/documents");
    expect(formData).toBeInstanceOf(FormData);
    expect((formData as FormData).get("file")).toBe(file);
  });
});

describe("fetchPointOfSaleById", () => {
  it("returns the POS when the backend responds OK", async () => {
    mockedApiClient.mockResolvedValue({ id: 2 });

    const pos = await fetchPointOfSaleById(2);

    expect(pos).toEqual({ id: 2 });
    expect(mockedApiClient).toHaveBeenCalledWith("/points-of-sale/2", {
      tags: ["pos-2"],
    });
  });

  it("returns null when the backend responds 404", async () => {
    mockedApiClient.mockRejectedValue(new ApiError("not found", 404));

    await expect(fetchPointOfSaleById(99)).resolves.toBeNull();
  });

  it("rethrows non-404 errors", async () => {
    mockedApiClient.mockRejectedValue(new ApiError("boom", 500));

    await expect(fetchPointOfSaleById(2)).rejects.toThrow(ApiError);
  });
});

describe("fetchPosOfficersOrEmpty", () => {
  it("returns the assignment history", async () => {
    const assignments = [{ officer: { id: "1" }, start_date: "01/03/2022" }];
    mockedApiClient.mockResolvedValue(assignments);

    await expect(fetchPosOfficersOrEmpty(2)).resolves.toEqual(assignments);
  });

  it("returns an empty array when the endpoint fails", async () => {
    mockedApiClient.mockRejectedValue(new ApiError("boom", 500));

    await expect(fetchPosOfficersOrEmpty(2)).resolves.toEqual([]);
  });
});

describe("fetchPosDocumentsOrEmpty", () => {
  it("returns the documents list", async () => {
    const documents = [{ id: 7, file_path: "a.pdf" }];
    mockedApiClient.mockResolvedValue(documents);

    await expect(fetchPosDocumentsOrEmpty(2)).resolves.toEqual(documents);
  });

  it("returns an empty array when the endpoint fails", async () => {
    mockedApiClient.mockRejectedValue(new ApiError("boom", 500));

    await expect(fetchPosDocumentsOrEmpty(2)).resolves.toEqual([]);
  });
});

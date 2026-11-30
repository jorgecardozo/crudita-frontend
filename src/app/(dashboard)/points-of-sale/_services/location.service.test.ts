import { afterEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "@/lib/api-client";
import { fetchLocalitiesByProvince, fetchProvinces } from "./location.service";

vi.mock("@/lib/api-client", () => ({
  apiClient: vi.fn(),
}));

const mockedApiClient = apiClient as ReturnType<typeof vi.fn>;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("location service", () => {
  it("fetches provinces from the catalog endpoint", async () => {
    const provinces = [{ id: 1, name: "Buenos Aires" }];
    mockedApiClient.mockResolvedValue(provinces);

    await expect(fetchProvinces()).resolves.toEqual(provinces);
    expect(mockedApiClient).toHaveBeenCalledWith("/location/provinces", {
      tags: ["location-provinces"],
      revalidate: 3600,
    });
  });

  it("fetches localities using the selected province id", async () => {
    const localities = [{ id: 10, name: "La Plata" }];
    mockedApiClient.mockResolvedValue(localities);

    await expect(fetchLocalitiesByProvince(1)).resolves.toEqual(localities);
    expect(mockedApiClient).toHaveBeenCalledWith("/location/1/localities", {
      tags: ["location-localities-1"],
      revalidate: 3600,
    });
  });

  it("propagates catalog errors to the action layer", async () => {
    const error = new Error("catalog unavailable");
    mockedApiClient.mockRejectedValue(error);

    await expect(fetchProvinces()).rejects.toBe(error);
  });
});

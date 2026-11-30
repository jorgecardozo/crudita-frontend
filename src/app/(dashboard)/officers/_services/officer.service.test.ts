import { afterEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "@/lib/api-client";
import { fetchAllUserGrpc } from "@/lib/services/user-grpc.service";
import { fetchOfficerById, fetchOfficerPointsOfSale } from "./officer.service";

vi.mock("@/lib/api-client", () => ({
  apiClient: vi.fn(),
}));

vi.mock("@/lib/services/user-grpc.service", () => ({
  fetchAllUserGrpc: vi.fn(),
  isUserEnabled: vi.fn(() => true),
}));

const mockedApiClient = apiClient as ReturnType<typeof vi.fn>;
const mockedFetchAllUserGrpc = fetchAllUserGrpc as ReturnType<typeof vi.fn>;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("fetchOfficerById", () => {
  it("returns the officer matching the id", async () => {
    mockedFetchAllUserGrpc.mockResolvedValue([
      { id: "1", first_name: "Ana" },
      { id: "2", first_name: "Luis" },
    ]);

    await expect(fetchOfficerById("2")).resolves.toEqual({
      id: "2",
      first_name: "Luis",
    });
  });

  it("returns null when the id is not found", async () => {
    mockedFetchAllUserGrpc.mockResolvedValue([{ id: "1" }]);

    await expect(fetchOfficerById("9")).resolves.toBeNull();
  });
});

describe("fetchOfficerPointsOfSale", () => {
  it("requests the officer's POS assignment history", async () => {
    mockedApiClient.mockResolvedValue([
      { point_of_sale: { id: 1 }, start_date: "01/03/2022" },
    ]);

    const result = await fetchOfficerPointsOfSale("5");

    expect(mockedApiClient).toHaveBeenCalledWith(
      "/assignments/officers/5/points-of-sale",
      { tags: ["officer-5-points-of-sale"] },
    );
    expect(result).toHaveLength(1);
  });
});

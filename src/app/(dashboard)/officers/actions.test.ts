// Libraries
import { beforeEach, describe, expect, it, vi } from "vitest";

// Types
import type { OfficerRow, UserGrpcDto } from "@/lib/types";

// Libs
import {
  fetchOfficers,
  getOfficersWithSupervisor,
} from "./_services/officer.service";
import { getOfficersAction, getOfficersForCombobox } from "./actions";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  updateTag: vi.fn(),
}));

vi.mock("./_services/officer.service", () => ({
  fetchOfficers: vi.fn(),
  fetchOfficerSupervisors: vi.fn(),
  assignSupervisorToOfficer: vi.fn(),
  getOfficersWithSupervisor: vi.fn(),
}));

const mockedGet = getOfficersWithSupervisor as ReturnType<typeof vi.fn>;
const mockedFetchOfficers = fetchOfficers as ReturnType<typeof vi.fn>;

const rows: OfficerRow[] = [
  {
    id: "1",
    cuitl: "20-11111111-1",
    legajo: "A001",
    lastName: "Muñoz",
    firstName: "Juan",
    status: "CONFIRMADO",
    enabled: true,
    supervisorName: "Pérez, María",
    effectiveDate: null,
    currentSupervisorId: null,
  },
  {
    id: "2",
    cuitl: "20-22222222-2",
    legajo: "A002",
    lastName: "Gomez",
    firstName: "Ana",
    status: "NO_CONFIRMADO",
    enabled: false,
    supervisorName: "Lopez, Carlos",
    effectiveDate: null,
    currentSupervisorId: null,
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  mockedGet.mockResolvedValue(rows);
});

describe("getOfficersAction", () => {
  it("maps status=ACTIVE to userAppEnabled=true server-side", async () => {
    const result = await getOfficersAction({ status: "ACTIVE" });
    expect(mockedGet).toHaveBeenCalledWith(true);
    expect(result).toEqual({ success: true, data: [rows[0]] });
  });

  it("maps status=INACTIVE to userAppEnabled=false server-side", async () => {
    const result = await getOfficersAction({ status: "INACTIVE" });
    expect(mockedGet).toHaveBeenCalledWith(false);
    expect(result).toEqual({ success: true, data: [rows[1]] });
  });

  it("sends no userAppEnabled for ALL/absent status", async () => {
    const result = await getOfficersAction({ status: "ALL" });
    expect(mockedGet).toHaveBeenCalledWith(undefined);
    expect(result.success && result.data).toHaveLength(2);
  });

  it("filters with the unified query across fields, any order", async () => {
    const bySupervisor = await getOfficersAction({ query: "perez" });
    expect(bySupervisor).toEqual({ success: true, data: [rows[0]] });

    const crossField = await getOfficersAction({ query: "maria munoz" });
    expect(crossField).toEqual({ success: true, data: [rows[0]] });
  });

  it("combines query and status", async () => {
    const result = await getOfficersAction({
      query: "gomez",
      status: "ACTIVE",
    });
    expect(result).toEqual({ success: true, data: [] });
  });

  it("sorts enabled first then by lastName/firstName", async () => {
    const result = await getOfficersAction({});
    expect(result.success && result.data?.map((o) => o.id)).toEqual(["1", "2"]);
  });

  it("returns an error result when the service throws", async () => {
    mockedGet.mockRejectedValue(new Error("down"));
    const result = await getOfficersAction({});
    expect(result.success).toBe(false);
  });
});

const grpcOfficer = (overrides: Partial<UserGrpcDto>): UserGrpcDto =>
  ({
    id: "1",
    first_name: "Juan",
    last_name: "Muñoz",
    email: "juan@x.com",
    cuitl: "20-11111111-1",
    birthdate: "1990-01-01",
    creation_date: "2024-01-01",
    status: "",
    last_modified_date: "2024-01-01",
    business_model: "",
    redmine_email: "",
    legajo: "A001",
    user_app_enabled: true,
    ...overrides,
  }) as UserGrpcDto;

describe("getOfficersForCombobox", () => {
  it("lists enabled officers even when the payload has no status field", async () => {
    mockedFetchOfficers.mockResolvedValue([
      grpcOfficer({ id: "1", last_name: "Muñoz", status: undefined }),
      grpcOfficer({ id: "2", last_name: "Gomez", status: undefined }),
    ]);
    const result = await getOfficersForCombobox();
    expect(result).toEqual({
      success: true,
      data: [
        { label: "Muñoz, Juan", value: "1" },
        { label: "Gomez, Juan", value: "2" },
      ],
    });
  });

  it("excludes disabled officers and normalizes the numeric flag", async () => {
    mockedFetchOfficers.mockResolvedValue([
      grpcOfficer({ id: "1", user_app_enabled: 1 }),
      grpcOfficer({ id: "2", user_app_enabled: false }),
      grpcOfficer({ id: "3", user_app_enabled: 0 }),
    ]);
    const result = await getOfficersForCombobox();
    expect(result.success && result.data?.map((o) => o.value)).toEqual(["1"]);
  });

  it("returns an empty list when the backend has no officers", async () => {
    mockedFetchOfficers.mockResolvedValue([]);
    const result = await getOfficersForCombobox();
    expect(result).toEqual({ success: true, data: [] });
  });

  it("returns an error result when the service throws", async () => {
    mockedFetchOfficers.mockRejectedValue(new Error("down"));
    const result = await getOfficersForCombobox();
    expect(result.success).toBe(false);
  });
});

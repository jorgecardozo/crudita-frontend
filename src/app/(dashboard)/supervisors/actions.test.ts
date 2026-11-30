// Libraries
import { beforeEach, describe, expect, it, vi } from "vitest";

// Types
import type { SupervisorRow, UserGrpcDto } from "@/lib/types";

// Libs
import {
  fetchSupervisors,
  getSupervisorsWithManager,
} from "./_services/supervisor.service";
import { getSupervisorsAction, getSupervisorsForCombobox } from "./actions";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  updateTag: vi.fn(),
}));

vi.mock("./_services/supervisor.service", () => ({
  fetchSupervisors: vi.fn(),
  fetchSupervisorManagers: vi.fn(),
  getSupervisorsWithManager: vi.fn(),
}));

vi.mock("@/lib/services/manager.service", () => ({
  assignSupervisorToManager: vi.fn(),
  fetchManagers: vi.fn(),
}));

const mockedGet = getSupervisorsWithManager as ReturnType<typeof vi.fn>;
const mockedFetchSupervisors = fetchSupervisors as ReturnType<typeof vi.fn>;

const rows: SupervisorRow[] = [
  {
    id: "1",
    cuitl: "20-11111111-1",
    legajo: "S001",
    lastName: "Suarez",
    firstName: "Luis",
    status: "CONFIRMADO",
    enabled: true,
    managerName: "Diaz, Pedro",
  },
  {
    id: "2",
    cuitl: "20-22222222-2",
    legajo: "S002",
    lastName: "Torres",
    firstName: "Elena",
    status: "NO_CONFIRMADO",
    enabled: false,
    managerName: "Ramos, Ana",
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  mockedGet.mockResolvedValue(rows);
});

describe("getSupervisorsAction", () => {
  it("maps status=ACTIVE to userAppEnabled=true server-side", async () => {
    const result = await getSupervisorsAction({ status: "ACTIVE" });
    expect(mockedGet).toHaveBeenCalledWith(true);
    expect(result).toEqual({ success: true, data: [rows[0]] });
  });

  it("maps status=INACTIVE to userAppEnabled=false server-side", async () => {
    const result = await getSupervisorsAction({ status: "INACTIVE" });
    expect(mockedGet).toHaveBeenCalledWith(false);
    expect(result).toEqual({ success: true, data: [rows[1]] });
  });

  it("sends no userAppEnabled for ALL/absent status", async () => {
    await getSupervisorsAction({ status: "ALL" });
    expect(mockedGet).toHaveBeenCalledWith(undefined);
  });

  it("filters with the unified query across fields including manager", async () => {
    const result = await getSupervisorsAction({ query: "ramos" });
    expect(result).toEqual({ success: true, data: [rows[1]] });
  });

  it("sorts enabled first then by lastName/firstName", async () => {
    const result = await getSupervisorsAction({});
    expect(result.success && result.data?.map((s) => s.id)).toEqual(["1", "2"]);
  });
});

const grpcSupervisor = (overrides: Partial<UserGrpcDto>): UserGrpcDto =>
  ({
    id: "1",
    first_name: "Luis",
    last_name: "Suarez",
    email: "luis@x.com",
    cuitl: "20-11111111-1",
    birthdate: "1990-01-01",
    creation_date: "2024-01-01",
    status: "",
    last_modified_date: "2024-01-01",
    business_model: "",
    redmine_email: "",
    legajo: "S001",
    user_app_enabled: true,
    ...overrides,
  }) as UserGrpcDto;

describe("getSupervisorsForCombobox", () => {
  it("lists all enabled supervisors even when the payload has no status field", async () => {
    mockedFetchSupervisors.mockResolvedValue([
      grpcSupervisor({ id: "1", last_name: "Suarez", status: undefined }),
      grpcSupervisor({ id: "2", last_name: "Torres", status: undefined }),
    ]);
    const result = await getSupervisorsForCombobox();
    expect(result).toEqual({
      success: true,
      data: [
        { label: "Suarez, Luis", value: "1" },
        { label: "Torres, Luis", value: "2" },
      ],
    });
  });

  it("excludes disabled supervisors and normalizes the numeric flag", async () => {
    mockedFetchSupervisors.mockResolvedValue([
      grpcSupervisor({ id: "1", user_app_enabled: 1 }),
      grpcSupervisor({ id: "2", user_app_enabled: false }),
      grpcSupervisor({ id: "3", user_app_enabled: 0 }),
    ]);
    const result = await getSupervisorsForCombobox();
    expect(result.success && result.data?.map((o) => o.value)).toEqual(["1"]);
  });

  it("returns an empty list when the backend has no supervisors", async () => {
    mockedFetchSupervisors.mockResolvedValue([]);
    const result = await getSupervisorsForCombobox();
    expect(result).toEqual({ success: true, data: [] });
  });

  it("returns an error result when the service throws", async () => {
    mockedFetchSupervisors.mockRejectedValue(new Error("down"));
    const result = await getSupervisorsForCombobox();
    expect(result.success).toBe(false);
  });
});

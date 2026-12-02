// @vitest-environment happy-dom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  PointOfSaleAssignmentDto,
  PointOfSaleDto,
  UserGrpcDto,
  UserRelationDto,
} from "@/lib/types";
import { PosAssignmentsTable } from "./pos-assignments-table";
import { SupervisorHistoryTable } from "./supervisor-history-table";

const push = vi.fn();
let currentSearch = "";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/officers/20090008",
  useSearchParams: () => new URLSearchParams(currentSearch),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a className={className} href={href}>
      {children}
    </a>
  ),
}));

const user = (overrides: Partial<UserGrpcDto> = {}): UserGrpcDto =>
  ({
    id: "20090008",
    first_name: "Agostina",
    last_name: "Barello",
    ...overrides,
  }) as UserGrpcDto;

const pos = (overrides: Partial<PointOfSaleDto> = {}): PointOfSaleDto =>
  ({
    id: 9,
    business_name: "ELVIS AUTOMOTORES SRL",
    code: 3690,
    ...overrides,
  }) as PointOfSaleDto;

afterEach(() => {
  cleanup();
  push.mockReset();
  currentSearch = "";
});

describe("SupervisorHistoryTable", () => {
  it("renders the supervisor name as plain text and the Sí badge", () => {
    const assignments: UserRelationDto[] = [
      {
        id: 1,
        user: user(),
        related_user: user({
          id: "1",
          first_name: "Jorge",
          last_name: "Cardozo",
        }),
        start_date: "2024-01-09",
        end_date: null,
      },
    ];

    render(<SupervisorHistoryTable assignments={assignments} />);

    const name = screen.getByText("Cardozo, Jorge");
    expect(name.tagName).not.toBe("A");
    expect(screen.getByText("Sí")).toBeTruthy();
  });

  it("marks finished relations as No", () => {
    const assignments: UserRelationDto[] = [
      {
        id: 1,
        user: user(),
        related_user: user({ first_name: "Jorge", last_name: "Cardozo" }),
        start_date: "2022-01-03",
        end_date: "2025-08-31",
      },
    ];

    render(<SupervisorHistoryTable assignments={assignments} />);

    expect(screen.getByText("No")).toBeTruthy();
  });

  it("shows the empty message when there are no supervisors", () => {
    render(<SupervisorHistoryTable assignments={[]} />);
    expect(screen.getByText("Sin historial.")).toBeTruthy();
  });
});

describe("PosAssignmentsTable", () => {
  it("links each point of sale to its detail page", () => {
    const assignments: PointOfSaleAssignmentDto[] = [
      {
        point_of_sale: pos(),
        start_date: "2026-11-17",
        end_date: null,
      },
    ];

    render(<PosAssignmentsTable assignments={assignments} />);

    const link = screen.getByRole("link", {
      name: "ELVIS AUTOMOTORES SRL",
    });
    expect(link.getAttribute("href")).toBe("/points-of-sale/9");
    expect(link.className).toContain("text-lupita-blue");
  });

  it("shows the empty message when there are no assignments", () => {
    render(<PosAssignmentsTable assignments={[]} />);
    expect(screen.getByText("No hay puntos de venta asignados.")).toBeTruthy();
  });
});

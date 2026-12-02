// @vitest-environment happy-dom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DocumentDto, UserAssignmentDto, UserGrpcDto } from "@/lib/types";
import { DocumentActions } from "./document-preview";
import { OfficerHistoryTable } from "./officer-history-table";

const push = vi.fn();
let currentSearch = "";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/points-of-sale/9",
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

afterEach(() => {
  cleanup();
  push.mockReset();
  currentSearch = "";
});

describe("OfficerHistoryTable", () => {
  it("links the assigned officer to the officer detail", () => {
    const assignments: UserAssignmentDto[] = [
      { officer: user(), start_date: "2026-11-17", end_date: null },
    ];

    render(<OfficerHistoryTable assignments={assignments} />);

    const link = screen.getByRole("link", { name: "Barello, Agostina" });
    expect(link.getAttribute("href")).toBe("/officers/20090008");
    expect(link.className).toContain("text-lupita-blue");
    expect(screen.getByText("Sí")).toBeTruthy();
  });

  it("renders a dash for legacy assignments without an officer", () => {
    const assignments: UserAssignmentDto[] = [
      { officer: null, start_date: "2022-03-01", end_date: "2025-08-31" },
    ];

    render(<OfficerHistoryTable assignments={assignments} />);

    expect(screen.getByText("No")).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("shows the empty message when there are no officers", () => {
    render(<OfficerHistoryTable assignments={[]} />);
    expect(screen.getByText("Sin oficiales asignados.")).toBeTruthy();
  });
});

describe("DocumentActions", () => {
  const document: DocumentDto = {
    id: 3,
    point_of_sale_id: 9,
    file_path: "contratos/9/ELVIS AUTOMOTORES SRL.pdf",
    created_at: "2026-01-01T00:00:00.000Z",
    created_by: "jdoe",
  };

  it("links the download to the content proxy with ?download=1", () => {
    render(<DocumentActions document={document} posId={9} />);

    const download = screen.getByRole("link", { name: /^Descargar/ });
    expect(download.getAttribute("href")).toBe(
      "/api/points-of-sale/9/documents/3/content?download=1",
    );
  });

  it("opens the preview modal with the proxied iframe and a loading state", async () => {
    render(<DocumentActions document={document} posId={9} />);

    await userEvent.click(
      screen.getByRole("button", { name: /^Previsualizar/ }),
    );

    const iframe = window.document.querySelector("iframe");
    expect(iframe?.getAttribute("src")).toBe(
      "/api/points-of-sale/9/documents/3/content",
    );
    expect(screen.getByLabelText("Cargando documento")).toBeTruthy();
  });
});

import { describe, expect, it, vi } from "vitest";
import { apiClientBinary } from "@/lib/api-client-binary";
import { ApiError } from "@/lib/api-error";
import { GET } from "./route";

vi.mock("@/lib/api-client-binary", () => ({
  apiClientBinary: vi.fn(),
}));

const mockBinary = apiClientBinary as ReturnType<typeof vi.fn>;

function request(url = "http://localhost/api/x") {
  return new Request(url);
}

function okResponse({
  disposition,
  contentType,
}: {
  disposition?: string;
  contentType?: string;
} = {}) {
  const headers = new Headers();
  if (disposition) headers.set("content-disposition", disposition);
  if (contentType) headers.set("content-type", contentType);
  return { data: new TextEncoder().encode("PDFBYTES").buffer, headers };
}

describe("GET /points-of-sale/:posId/documents/:id/content", () => {
  const params = Promise.resolve({ posId: "9", id: "3" });

  it("serves the document inline with a sanitized filename", async () => {
    mockBinary.mockResolvedValue(
      okResponse({
        disposition:
          'attachment; filename="contratos/9/ELVIS AUTOMOTORES SRL.pdf"',
        contentType: "application/pdf",
      }),
    );

    const res = await GET(request(), { params });

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    const disposition = res.headers.get("Content-Disposition") ?? "";
    expect(disposition).toContain("inline");
    expect(disposition).toContain('filename="ELVIS AUTOMOTORES SRL.pdf"');
    expect(await res.text()).toBe("PDFBYTES");
  });

  it("forces attachment when ?download=1", async () => {
    mockBinary.mockResolvedValue(
      okResponse({
        disposition: 'attachment; filename="doc.pdf"',
        contentType: "application/pdf",
      }),
    );

    const res = await GET(request("http://localhost/api/x?download=1"), {
      params,
    });

    expect(res.headers.get("Content-Disposition")).toContain("attachment");
  });

  it("decodes RFC 5987 filename* and keeps only the basename", async () => {
    mockBinary.mockResolvedValue(
      okResponse({
        disposition:
          "attachment; filename*=UTF-8''contratos%2F9%2FELVIS%20AUTOMOTORES%20SRL.pdf",
        contentType: "application/pdf",
      }),
    );

    const res = await GET(request(), { params });
    const disposition = res.headers.get("Content-Disposition") ?? "";

    expect(disposition).toContain('filename="ELVIS AUTOMOTORES SRL.pdf"');
    expect(disposition).toContain("filename*=UTF-8''");
  });

  it("infers content type from the extension when upstream is octet-stream", async () => {
    mockBinary.mockResolvedValue(
      okResponse({
        disposition: 'attachment; filename="contrato.pdf"',
        contentType: "application/octet-stream",
      }),
    );

    const res = await GET(request(), { params });

    expect(res.headers.get("Content-Type")).toBe("application/pdf");
  });

  it("keeps a meaningful upstream content type", async () => {
    mockBinary.mockResolvedValue(
      okResponse({
        disposition: 'attachment; filename="foto.png"',
        contentType: "image/png",
      }),
    );

    const res = await GET(request(), { params });

    expect(res.headers.get("Content-Type")).toBe("image/png");
  });

  it("passes through the backend status on ApiError", async () => {
    mockBinary.mockRejectedValue(new ApiError("no encontrado", 404));

    const res = await GET(request(), { params });

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: "No se pudo obtener el documento",
    });
  });

  it("returns 500 on unexpected errors", async () => {
    mockBinary.mockRejectedValue(new Error("boom"));

    const res = await GET(request(), { params });

    expect(res.status).toBe(500);
  });
});

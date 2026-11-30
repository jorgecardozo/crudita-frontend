// Libraries
import { NextResponse } from "next/server";

// Libs
import { apiClientBinary } from "@/lib/api-client-binary";
import { ApiError } from "@/lib/api-error";

export const runtime = "nodejs";

function parseFilename(disposition: string | null, fallback: string) {
  const utf8 = disposition?.match(/filename\*=(?:UTF-8'')?([^;]+)/i)?.[1];
  const ascii = disposition?.match(/filename="?([^";]+)"?/)?.[1];
  const raw = utf8 ? decodeURIComponent(utf8) : (ascii ?? fallback);
  return raw.split(/[\\/]/).pop() || fallback;
}

function contentDisposition(filename: string, download: boolean) {
  const type = download ? "attachment" : "inline";
  const ascii = filename.replace(/[^\x20-\x7E]/g, "_").replace(/"/g, "'");
  const encoded = encodeURIComponent(filename).replace(/'/g, "%27");
  return `${type}; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  txt: "text/plain",
  csv: "text/csv",
  xml: "application/xml",
  json: "application/json",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

function contentTypeFor(upstreamType: string | null, filename: string) {
  if (upstreamType && upstreamType !== "application/octet-stream") {
    return upstreamType;
  }
  const extension = filename.split(".").pop()?.toLowerCase() ?? "";
  return (
    MIME_BY_EXTENSION[extension] ?? upstreamType ?? "application/octet-stream"
  );
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ posId: string; id: string }> },
) {
  const { posId, id } = await params;
  try {
    const { data, headers } = await apiClientBinary(
      `/points-of-sale/${posId}/documents/${id}/content`,
    );

    const isDownload =
      new URL(request.url).searchParams.get("download") === "1";
    const filename = parseFilename(
      headers.get("content-disposition"),
      `documento-${id}`,
    );

    return new NextResponse(data, {
      headers: {
        "Content-Disposition": contentDisposition(filename, isDownload),
        "Content-Length": String(data.byteLength),
        "Content-Type": contentTypeFor(headers.get("content-type"), filename),
      },
    });
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 500;
    return NextResponse.json(
      { error: "No se pudo obtener el documento" },
      { status },
    );
  }
}

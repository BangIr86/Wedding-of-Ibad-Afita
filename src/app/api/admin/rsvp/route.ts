import { NextRequest, NextResponse } from "next/server";
import { getAdminRole } from "@/lib/admin-auth";
import { deleteRsvpById, listRsvps } from "@/lib/rsvp-store";

export const dynamic = "force-dynamic";

function unauthorizedResponse() {
  return NextResponse.json(
    { ok: false, error: "Sesi admin tidak valid." },
    { status: 401 }
  );
}

export async function GET(request: NextRequest) {
  const role = getAdminRole(request);
  if (!role) {
    return unauthorizedResponse();
  }

  try {
    const result = await listRsvps();
    return NextResponse.json(
      {
        ok: true,
        entries: result.entries,
        summary: result.summary,
        mode: result.mode,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("[GET /api/admin/rsvp]", error);
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal memuat daftar RSVP.",
      },
      { status: 502 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const role = getAdminRole(request);
  if (!role) {
    return unauthorizedResponse();
  }
  if (role !== "super") {
    return NextResponse.json(
      { ok: false, error: "Hanya Super Admin yang dapat menghapus ucapan RSVP." },
      { status: 403 }
    );
  }

  const id = request.nextUrl.searchParams.get("id")?.trim() ?? "";
  if (!id) {
    return NextResponse.json(
      { ok: false, error: "Parameter id wajib diisi." },
      { status: 400 }
    );
  }

  try {
    const result = await deleteRsvpById(id);
    return NextResponse.json(
      { ok: true, deleted: result.deleted, mode: result.mode },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("[DELETE /api/admin/rsvp]", error);
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error ? error.message : "Gagal menghapus ucapan.",
      },
      { status: 502 }
    );
  }
}

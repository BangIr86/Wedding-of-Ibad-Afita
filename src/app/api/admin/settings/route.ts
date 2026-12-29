import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getAdminRole } from "@/lib/admin-auth";
import {
  extractEditableSettings,
  getWeddingConfigWithMeta,
  resetWeddingSettings,
  saveWeddingSettings,
} from "@/lib/settings-store";
import { editableWeddingSettingsSchema } from "@/lib/settings-validation";

export const dynamic = "force-dynamic";

function unauthorizedResponse() {
  return NextResponse.json(
    { ok: false, error: "Sesi admin tidak valid atau sudah berakhir." },
    { status: 401 }
  );
}

export async function GET(request: NextRequest) {
  const role = getAdminRole(request);
  if (!role) {
    return unauthorizedResponse();
  }

  try {
    const { config, mode, updatedAt } = await getWeddingConfigWithMeta();
    return NextResponse.json(
      {
        ok: true,
        role,
        settings: extractEditableSettings(config),
        mode,
        updatedAt,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("[GET /api/admin/settings]", error);
    return NextResponse.json(
      { ok: false, error: "Gagal memuat pengaturan undangan." },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  const role = getAdminRole(request);
  if (!role) {
    return unauthorizedResponse();
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format JSON tidak valid." },
      { status: 400 }
    );
  }

  const parsed = editableWeddingSettingsSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const pathLabel = first?.path?.join(".") || "data";
    return NextResponse.json(
      {
        ok: false,
        error: `Input tidak valid pada "${pathLabel}": ${first?.message || "Periksa kembali isian Anda."}`,
      },
      { status: 400 }
    );
  }

  try {
    // Server-side role scoping:
    // - super: boleh mengubah seluruh pengaturan
    // - groom: hanya boleh mengubah Resepsi Pihak Pria (events.groomReception)
    // - bride: hanya boleh mengubah Resepsi Pihak Wanita (events.items[1])
    let payloadToSave = parsed.data;

    if (role !== "super") {
      const currentMeta = await getWeddingConfigWithMeta();
      const currentSettings = extractEditableSettings(currentMeta.config);

      if (role === "groom") {
        payloadToSave = {
          ...currentSettings,
          events: {
            ...currentSettings.events,
            groomReception:
              parsed.data.events.groomReception ??
              currentSettings.events.groomReception,
          },
        };
      } else if (role === "bride") {
        const nextBrideReception =
          parsed.data.events.items[1] ?? currentSettings.events.items[1];
        const currentAkad = currentSettings.events.items[0];
        payloadToSave = {
          ...currentSettings,
          events: {
            ...currentSettings.events,
            items:
              currentAkad && nextBrideReception
                ? [currentAkad, nextBrideReception]
                : currentSettings.events.items,
          },
        };
      }
    }

    const { config, mode, updatedAt } = await saveWeddingSettings(payloadToSave);

    revalidatePath("/");
    revalidatePath("/opengraph-image");
    revalidatePath("/generator");

    return NextResponse.json(
      {
        ok: true,
        role,
        settings: extractEditableSettings(config),
        mode,
        updatedAt,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("[PUT /api/admin/settings]", error);
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal menyimpan pengaturan undangan.",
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
      {
        ok: false,
        error: "Hanya Super Admin yang dapat mereset seluruh pengaturan.",
      },
      { status: 403 }
    );
  }

  try {
    const { config, mode, updatedAt } = await resetWeddingSettings();

    revalidatePath("/");
    revalidatePath("/opengraph-image");
    revalidatePath("/generator");

    return NextResponse.json(
      {
        ok: true,
        role,
        settings: extractEditableSettings(config),
        mode,
        updatedAt,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("[DELETE /api/admin/settings]", error);
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal mereset pengaturan ke default.",
      },
      { status: 502 }
    );
  }
}

import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { verifyAdminUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

const imageTypes = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

export async function POST(request: Request) {
  const admin = await verifyAdminUser();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });
    }
    if (!Object.prototype.hasOwnProperty.call(imageTypes, file.type) || file.size === 0 || file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "Choose a JPEG, PNG, or WebP image up to 5 MB." }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const isValidImage = file.type === "image/jpeg"
      ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
      : file.type === "image/png"
        ? bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
        : bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
          bytes.subarray(8, 12).toString("ascii") === "WEBP";
    if (!isValidImage) {
      return NextResponse.json({ error: "The uploaded file is not a valid image." }, { status: 400 });
    }

    const extension = imageTypes[file.type as keyof typeof imageTypes];
    const path = `poster-${randomUUID()}.${extension}`;
    const supabase = createAdminClient();
    const { error } = await supabase.storage
      .from("event-posters")
      .upload(path, bytes, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });
    if (error) throw error;

    const { data } = supabase.storage.from("event-posters").getPublicUrl(path);
    return NextResponse.json({ posterUrl: data.publicUrl });
  } catch (error) {
    console.error("POST /api/admin/poster failed:", error);
    return NextResponse.json({ error: "Unable to upload poster." }, { status: 500 });
  }
}

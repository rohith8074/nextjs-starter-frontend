import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

const ALLOWED = new Set(["image/png", "image/jpeg", "image/svg+xml", "image/webp", "image/gif"]);
const EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/svg+xml": "svg",
  "image/webp": "webp",
  "image/gif": "gif",
};
const MAX_BYTES = 2 * 1024 * 1024; // 2MB

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("logo");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No logo file provided." }, { status: 400 });
    }
    if (!ALLOWED.has(file.type)) {
      return NextResponse.json(
        { error: "Unsupported file type. Use PNG, JPG, SVG, WEBP, or GIF." },
        { status: 400 }
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "Logo must be smaller than 2MB." }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());

    // Slugify the brand name (if supplied) for a readable, collision-resistant filename.
    const rawName = (formData.get("name") as string | null) ?? "logo";
    const slug =
      rawName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40) || "logo";
    const ext = EXT[file.type];
    const fileName = `${slug}-${Date.now()}.${ext}`;

    const logosDir = path.join(process.cwd(), "public", "logos");
    await mkdir(logosDir, { recursive: true });
    await writeFile(path.join(logosDir, fileName), bytes);

    // Public URL served statically by Next from /public.
    return NextResponse.json({ url: `/logos/${fileName}` });
  } catch (err) {
    console.error("Logo upload failed:", err);
    return NextResponse.json({ error: "Failed to save logo." }, { status: 500 });
  }
}

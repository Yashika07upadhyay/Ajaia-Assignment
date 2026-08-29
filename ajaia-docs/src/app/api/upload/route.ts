import { NextRequest, NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { importFile, SUPPORTED_EXTENSIONS } from "@/lib/fileImport";
import { createDocument } from "@/lib/repo";

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB — generous for text-based imports

export async function POST(req: NextRequest) {
  const userId = getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart/form-data with a 'file' field" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  if (file.size === 0) {
    return NextResponse.json({ error: "File is empty" }, { status: 400 });
  }
  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ error: "File exceeds 5MB limit" }, { status: 400 });
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  try {
    const { title, content } = await importFile(file.name, buffer);
    const doc = createDocument({
      title,
      content: JSON.stringify(content),
      ownerId: userId,
    });
    return NextResponse.json({ document: doc }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to import file";
    return NextResponse.json({ error: message, supported: SUPPORTED_EXTENSIONS }, { status: 400 });
  }
}

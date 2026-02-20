import { mkdir, writeFile, readFile } from "fs/promises";
import path from "path";

const UPLOAD_DIR = process.env.UPLOAD_DIR ?? path.join(process.cwd(), "uploads");
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME = "application/pdf";

export interface SaveResult {
  path: string;
  relativePath: string;
}

export async function ensureUploadDir(): Promise<void> {
  await mkdir(UPLOAD_DIR, { recursive: true });
}

export async function savePdf(
  file: File | { arrayBuffer: () => Promise<ArrayBuffer>; name: string; type: string },
): Promise<SaveResult> {
  if (file.type !== ALLOWED_MIME) {
    throw new Error("Only PDF files are allowed");
  }
  const buffer = await file.arrayBuffer();
  if (buffer.byteLength > MAX_FILE_SIZE_BYTES) {
    throw new Error(`File too large. Maximum size is ${MAX_FILE_SIZE_BYTES / 1024 / 1024} MB`);
  }
  await ensureUploadDir();
  const safeName = `${Date.now()}-${(file.name || "document").replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const relativePath = path.join("pdfs", safeName);
  const fullPath = path.join(UPLOAD_DIR, relativePath);
  const dir = path.dirname(fullPath);
  await mkdir(dir, { recursive: true });
  await writeFile(fullPath, Buffer.from(buffer));
  return { path: fullPath, relativePath };
}

export async function readPdfBuffer(relativePath: string): Promise<Buffer> {
  const fullPath = path.join(UPLOAD_DIR, relativePath);
  return readFile(fullPath);
}

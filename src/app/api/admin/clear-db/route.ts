import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { readdir, rm } from "fs/promises";
import path from "path";

const UPLOAD_DIR = process.env.UPLOAD_DIR ?? path.join(process.cwd(), "uploads");

export async function DELETE() {
  try {
    // Delete all submissions (evaluations will be cascade deleted)
    await prisma.submission.deleteMany();

    // Clean up uploaded PDF files
    try {
      const pdfsDir = path.join(UPLOAD_DIR, "pdfs");
      const files = await readdir(pdfsDir);
      await Promise.all(
        files.map((file) => rm(path.join(pdfsDir, file), { force: true })),
      );
    } catch (err) {
      // Directory might not exist or be empty, that's fine
      console.warn("Could not clean up PDF files:", err);
    }

    return NextResponse.json({ success: true, message: "Database cleared" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to clear database";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import { NextRequest } from "next/server";
import { getProgress } from "@/lib/progress-store";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const { sessionId } = await params;
  const progress = getProgress(sessionId);

  if (!progress) {
    return new Response(JSON.stringify({ error: "Progress not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify(progress), {
    headers: { "Content-Type": "application/json" },
  });
}

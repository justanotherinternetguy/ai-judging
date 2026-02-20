import { NextRequest } from "next/server";
import { getProgress } from "@/lib/progress-store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const { sessionId } = await params;

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      let isClosed = false;
      let lastProgress: ReturnType<typeof getProgress> = null;
      
      const closeStream = () => {
        if (!isClosed) {
          isClosed = true;
          if (interval) {
            clearInterval(interval);
          }
          try {
            controller.close();
          } catch (err) {
            // Stream might already be closed
          }
        }
      };

      let interval: NodeJS.Timeout | null = null;

      // Send initial connection message
      try {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "connected" })}\n\n`));
      } catch (err) {
        console.error("Error sending initial SSE message:", err);
        closeStream();
        return;
      }

      // Poll for progress updates
      interval = setInterval(() => {
        if (isClosed) {
          return;
        }

        try {
          const progress = getProgress(sessionId);
          
          // Only send update if progress changed
          if (progress && progress !== lastProgress) {
            lastProgress = progress;
            const message = `data: ${JSON.stringify(progress)}\n\n`;
            try {
              controller.enqueue(encoder.encode(message));
            } catch (err) {
              console.error("Error enqueueing SSE message:", err);
              closeStream();
              return;
            }
            
            // Close stream when complete or error
            if (progress.status === "complete" || progress.status === "error") {
              // Wait a bit before closing to ensure the final message is sent
              setTimeout(() => closeStream(), 500);
            }
          }
          // Don't close if progress not found yet - it might be initializing
        } catch (err) {
          console.error("Error in SSE stream:", err);
          closeStream();
        }
      }, 100); // Poll every 100ms

      // Cleanup on client disconnect
      request.signal.addEventListener("abort", () => {
        closeStream();
      });

      // Timeout after 5 minutes to prevent hanging connections
      setTimeout(() => {
        if (!isClosed) {
          closeStream();
        }
      }, 5 * 60 * 1000);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

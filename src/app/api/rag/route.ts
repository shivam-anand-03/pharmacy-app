import { type NextRequest, NextResponse } from "next/server";
import { askRag } from "@/server/core/lang-chain";
import { systemPrompt } from "@/server/utils/prompts";

// Plain REST wrapper around the RAG pipeline so external clients (Postman, curl,
// etc.) can call it with a normal JSON body instead of tRPC's superjson format.
// POST /api/rag  ->  { "query": "aspirin" }
export async function POST(req: NextRequest) {
  try {
    const body: unknown = await req.json().catch(() => ({}));
    const query =
      typeof (body as { query?: unknown })?.query === "string"
        ? (body as { query: string }).query.trim()
        : "";

    if (query.length < 2) {
      return NextResponse.json(
        { success: false, error: "Query must be at least 2 characters long" },
        { status: 400 },
      );
    }

    const response = await askRag(query, systemPrompt);
    return NextResponse.json({ success: true, query, response });
  } catch (error) {
    // Surface the real error instead of a generic message — this is what the
    // tRPC catch block was hiding.
    console.error("RAG route error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}

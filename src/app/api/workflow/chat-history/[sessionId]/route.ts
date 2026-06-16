import { NextResponse } from "next/server";
import { getChatHistory } from "@/lib/workflow/db";

export async function GET(_: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  try {
    const { sessionId } = await params;
    const messages = await getChatHistory(sessionId);
    return NextResponse.json({ messages });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

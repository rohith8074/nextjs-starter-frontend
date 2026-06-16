import { NextResponse } from "next/server";
import { getAuditLogs } from "@/lib/workflow/db";

export async function GET(_: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  try {
    const { sessionId } = await params;
    const logs = await getAuditLogs(sessionId);
    return NextResponse.json({ logs });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

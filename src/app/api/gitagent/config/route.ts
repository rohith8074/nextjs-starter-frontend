import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    agentId: process.env.GITAGENT_LYZR_AGENT_ID || "",
  });
}

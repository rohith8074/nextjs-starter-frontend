/**
 * GET /api/gitagent/traces
 *
 * Fetches agent_traces records from MongoDB, sorted newest first.
 * Each record was written by /api/gitagent/query after a SDK run completes.
 *
 * Query params:
 *   limit  (default 50)
 *   page   (default 1)
 *   status (optional: "success" | "error")
 */

import { NextRequest, NextResponse } from "next/server";
import clientPromise, { dbName } from "@/lib/mongodb";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const limit  = Math.min(parseInt(searchParams.get("limit")  || "50"),  200);
  const page   = Math.max(parseInt(searchParams.get("page")   || "1"),   1);
  const status = searchParams.get("status");

  try {
    const client = await clientPromise;
    const db     = client.db(dbName);
    const col    = db.collection("agent_traces");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = {};
    if (status) filter.status = status;

    const [total, traces] = await Promise.all([
      col.countDocuments(filter),
      col
        .find(filter)
        .sort({ created_at: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),
    ]);

    return NextResponse.json({
      total,
      page,
      limit,
      traces: traces.map(t => ({
        _id:        t._id.toString(),
        trace_id:   t.trace_id,
        agent_id:   t.agent_id,
        prompt:     t.prompt,
        output:     t.output,
        events:     t.events,
        tokens:     t.tokens,
        latency_ms: t.latency_ms,
        cost_usd:   t.cost_usd,
        status:     t.status,
        error:      t.error,
        created_at: t.created_at,
      })),
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

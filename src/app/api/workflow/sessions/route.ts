import { NextResponse } from "next/server";
import clientPromise, { dbName } from "@/lib/mongodb";
import { ObjectId } from "mongodb";

export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db(dbName);

    const sessions = await db
      .collection("workflow_sessions")
      .find({})
      .sort({ updatedAt: -1 })
      .limit(100)
      .toArray();

    // Batch-fetch linked workflows
    const workflowIds = sessions
      .filter((s) => s.workflowId)
      .map((s) => {
        try { return new ObjectId(s.workflowId as string); } catch { return null; }
      })
      .filter(Boolean) as ObjectId[];

    const workflowDocs = workflowIds.length
      ? await db.collection("workflow_designs")
          .find({ _id: { $in: workflowIds } })
          .toArray()
      : [];

    const workflowMap = Object.fromEntries(
      workflowDocs.map((w) => [w._id.toString(), w])
    );

    const enriched = sessions.map((s) => {
      const wf = s.workflowId ? workflowMap[s.workflowId as string] : null;
      return {
        sessionId:   s.sessionId,
        phase:       s.phase,
        workflowId:  s.workflowId ?? null,
        workflowName: wf ? (wf.name as string) : null,
        workflowNodes: wf ? ((wf.nodes as unknown[]) ?? []).length : 0,
        workflowStatus: wf ? (wf.status as string) : null,
        createdAt:   s.createdAt,
        updatedAt:   s.updatedAt,
      };
    });

    return NextResponse.json({ sessions: enriched });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

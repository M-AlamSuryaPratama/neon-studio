import { NextRequest, NextResponse } from "next/server";
import { runProductionPipeline } from "@/lib/pipeline";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      channel?: string;
      niche?: string;
      topic?: string;
    };

    const result = await runProductionPipeline({
      channel: body.channel || "ANIMISTERI",
      niche: body.niche || "Horor & Dark Cinematic",
      topic: body.topic || "Misteri di balik kabut malam",
    });

    return NextResponse.json({
      ok: true,
      job: result.job,
      data: result.db,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Pipeline failed";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}

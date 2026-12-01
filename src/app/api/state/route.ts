import { NextResponse } from "next/server";
import { readStudioDb } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = readStudioDb();
    return NextResponse.json({ ok: true, data: db });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to load state";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}

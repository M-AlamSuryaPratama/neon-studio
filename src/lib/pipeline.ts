import { appendLog, readStudioDb, writeStudioDb } from "./store";
import { generateScriptAndVisuals } from "./gemini";
import { synthesizeVoiceover } from "./elevenlabs";
import { AgentRole, ProductionJob, StudioDatabase } from "@/types/studio";

function setAgentState(
  db: StudioDatabase,
  role: AgentRole,
  status: "STANDBY" | "RUNNING" | "READY" | "ERROR",
  engineOverride?: string
): void {
  const now = new Date().toISOString();
  db.agents = db.agents.map((agent) => {
    if (agent.id !== role) return agent;
    return {
      ...agent,
      status,
      engine: engineOverride || agent.engine,
      lastRunAt: now,
    };
  });
}

export async function runProductionPipeline(input: {
  channel: string;
  niche: string;
  topic: string;
}): Promise<{ job: ProductionJob; db: StudioDatabase }> {
  const channel = input.channel.trim() || "ANIMISTERI";
  const niche = input.niche.trim() || "Horor & Dark Cinematic";
  const topic = input.topic.trim() || "Suara langkah kaki di lorong kosong jam 02:00";

  const db = readStudioDb();
  const jobId = `job-${Date.now()}`;

  setAgentState(db, "manager", "RUNNING");
  appendLog(
    db,
    "agent",
    "AI Manager",
    `Memulai pipeline produksi untuk channel "${channel}" | Topik: "${topic}".`
  );

  setAgentState(db, "script", "RUNNING");
  setAgentState(db, "visual", "RUNNING");
  const scriptRes = await generateScriptAndVisuals({ channel, niche, topic });

  setAgentState(
    db,
    "script",
    "READY",
    scriptRes.usedFallback ? "Local Script Fallback" : process.env.GEMINI_MODEL || "gemini-2.5-flash"
  );
  setAgentState(
    db,
    "visual",
    "READY",
    scriptRes.usedFallback ? "Local Visual Prompt Engine" : process.env.GEMINI_MODEL || "gemini-2.5-flash"
  );

  appendLog(
    db,
    scriptRes.usedFallback ? "warn" : "agent",
    "Script & Visual Agent",
    `${scriptRes.visualPrompts.length} prompt visual siap. ${scriptRes.note}`
  );

  setAgentState(db, "voice", "RUNNING");
  const voiceRes = await synthesizeVoiceover({
    jobId,
    text: scriptRes.scriptText,
  });

  setAgentState(
    db,
    "voice",
    "READY",
    voiceRes.usedFallback ? "Local WAV Generator" : "ElevenLabs TTS"
  );
  appendLog(
    db,
    voiceRes.usedFallback ? "warn" : "output",
    "Voice Agent",
    `Aset suara siap (${voiceRes.filename}). ${voiceRes.note}`
  );

  setAgentState(db, "quality", "RUNNING");
  const wordCount = scriptRes.scriptText.split(/\s+/).filter(Boolean).length;
  let score = 70;
  if (wordCount >= 35 && wordCount <= 140) score += 15;
  if (scriptRes.visualPrompts.length >= 3) score += 10;
  if (!scriptRes.usedFallback) score += 5;
  const qualityScore = Math.min(100, score);

  const qualityNotes = `Panjang naskah ${wordCount} kata, ${scriptRes.visualPrompts.length} adegan visual, format audio ${voiceRes.format.toUpperCase()}.`;
  setAgentState(db, "quality", "READY");
  appendLog(db, "agent", "Quality Agent", `Skor kelayakan ${qualityScore}/100. ${qualityNotes}`);

  setAgentState(db, "analytics", "RUNNING");
  const job: ProductionJob = {
    id: jobId,
    createdAt: new Date().toISOString(),
    channel,
    niche,
    topic,
    scriptText: scriptRes.scriptText,
    visualPrompts: scriptRes.visualPrompts,
    audioFileUrl: voiceRes.audioDataUrl,
    audioFilename: voiceRes.filename,
    qualityScore,
    qualityNotes,
    status: scriptRes.usedFallback || voiceRes.usedFallback ? "PARTIAL" : "COMPLETED",
  };

  db.jobs.unshift(job);
  if (db.jobs.length > 10) {
    db.jobs = db.jobs.slice(0, 10);
  }

  const totalRuns = db.stats.totalRuns + 1;
  const prevTotalScore = db.stats.avgQualityScore * db.stats.totalRuns;
  const avgQualityScore = Number(((prevTotalScore + qualityScore) / totalRuns).toFixed(1));
  const totalAudioAssets = db.stats.totalAudioAssets + 1;

  db.stats = {
    totalRuns,
    avgQualityScore,
    totalAudioAssets,
  };

  setAgentState(db, "analytics", "READY");
  setAgentState(db, "manager", "READY");
  appendLog(db, "output", "AI Manager", `Job ${job.id} selesai diproses.`);

  writeStudioDb(db);
  return { job, db };
}

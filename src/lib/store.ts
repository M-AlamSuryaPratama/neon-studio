import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ActivityLog, StudioDatabase } from "@/types/studio";

const IS_VERCEL = Boolean(process.env.VERCEL);
const BASE_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), "neon-studio-data")
  : path.join(process.cwd(), "data");
const DB_FILE = path.join(BASE_DIR, "studio-db.json");

function createInitialData(): StudioDatabase {
  const now = new Date().toISOString();
  return {
    agents: [
      {
        id: "manager",
        name: "AI Manager",
        department: "ORCHESTRATOR",
        description:
          "Mengatur alur kerja, membagi tugas ke tiap agent, dan menjaga antrean produksi.",
        engine: process.env.GEMINI_MODEL || "gemini-2.5-flash",
        status: "READY",
        lastRunAt: now,
      },
      {
        id: "script",
        name: "Script Agent",
        department: "COPY & STORY",
        description:
          "Menyusun hook pembuka, narasi utama, dan CTA singkat untuk TikTok & YouTube Shorts.",
        engine: process.env.GEMINI_MODEL || "gemini-2.5-flash",
        status: "STANDBY",
        lastRunAt: null,
      },
      {
        id: "visual",
        name: "Visual Agent",
        department: "SCENE & ART",
        description:
          "Memecah naskah menjadi prompt adegan visual bergaya gelap/sinematik.",
        engine: process.env.GEMINI_MODEL || "gemini-2.5-flash",
        status: "STANDBY",
        lastRunAt: null,
      },
      {
        id: "voice",
        name: "Voice Agent",
        department: "ELEVENLABS TTS",
        description: "Mengubah naskah menjadi file audio narasi siap pakai.",
        engine: "ElevenLabs TTS / WAV Fallback",
        status: "STANDBY",
        lastRunAt: null,
      },
      {
        id: "quality",
        name: "Quality Agent",
        department: "QA GATE",
        description:
          "Memeriksa panjang naskah, kelengkapan prompt visual, dan audio sebelum rilis.",
        engine: "Rule + LLM Critic",
        status: "STANDBY",
        lastRunAt: null,
      },
      {
        id: "analytics",
        name: "Analytics Agent",
        department: "TELEMETRY",
        description:
          "Merekap histori produksi, skor kualitas, dan kesiapan aset per channel.",
        engine: "N3ON Metrics Engine",
        status: "READY",
        lastRunAt: now,
      },
    ],
    logs: [
      {
        id: "log-init-1",
        timestamp: now,
        type: "system",
        actor: "SYSTEM",
        message: IS_VERCEL
          ? "N3ON Studio aktif dalam mode Cloud Serverless (Vercel)."
          : "N3ON Studio aktif dalam mode Local Workstation.",
      },
      {
        id: "log-init-2",
        timestamp: now,
        type: "agent",
        actor: "AI Manager",
        message: "Siap menerima perintah produksi konten baru dari Operator.",
      },
    ],
    jobs: [],
    stats: {
      totalRuns: 0,
      avgQualityScore: 0,
      totalAudioAssets: 0,
    },
  };
}

export function ensureStorage(): void {
  if (!fs.existsSync(BASE_DIR)) {
    fs.mkdirSync(BASE_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(
      DB_FILE,
      JSON.stringify(createInitialData(), null, 2),
      "utf8"
    );
  }
}

export function readStudioDb(): StudioDatabase {
  ensureStorage();
  try {
    const raw = fs.readFileSync(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as StudioDatabase;
    if (!Array.isArray(parsed.agents) || !Array.isArray(parsed.jobs)) {
      const fresh = createInitialData();
      writeStudioDb(fresh);
      return fresh;
    }
    return parsed;
  } catch {
    const fresh = createInitialData();
    writeStudioDb(fresh);
    return fresh;
  }
}

export function writeStudioDb(data: StudioDatabase): void {
  ensureStorage();
  const tempPath = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tempPath, DB_FILE);
}

export function appendLog(
  db: StudioDatabase,
  type: ActivityLog["type"],
  actor: string,
  message: string
): void {
  db.logs.unshift({
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    type,
    actor,
    message,
  });
  if (db.logs.length > 60) {
    db.logs = db.logs.slice(0, 60);
  }
}

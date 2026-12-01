export type AgentRole =
  | "manager"
  | "script"
  | "visual"
  | "voice"
  | "quality"
  | "analytics";

export type AgentStatus = "STANDBY" | "RUNNING" | "READY" | "ERROR";

export interface AgentCard {
  id: AgentRole;
  name: string;
  department: string;
  description: string;
  engine: string;
  status: AgentStatus;
  lastRunAt: string | null;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  type: "system" | "agent" | "output" | "warn";
  actor: string;
  message: string;
}

export interface ProductionJob {
  id: string;
  createdAt: string;
  channel: string;
  niche: string;
  topic: string;
  scriptText: string;
  visualPrompts: string[];
  audioFileUrl: string | null;
  audioFilename: string;
  qualityScore: number;
  qualityNotes: string;
  status: "COMPLETED" | "PARTIAL";
}

export interface StudioDatabase {
  agents: AgentCard[];
  logs: ActivityLog[];
  jobs: ProductionJob[];
  stats: {
    totalRuns: number;
    avgQualityScore: number;
    totalAudioAssets: number;
  };
}

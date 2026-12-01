"use client";

import React, { useEffect, useState } from "react";
import { ProductionJob, StudioDatabase } from "@/types/studio";

export default function StudioCommandCenterPage() {
  const [db, setDb] = useState<StudioDatabase | null>(null);
  const [channel, setChannel] = useState("ANIMISTERI");
  const [niche, setNiche] = useState("Horor & Dark Cinematic");
  const [topic, setTopic] = useState("Suara ketukan pintu jam 02:30 di tepi hutan");
  const [running, setRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedJob, setSelectedJob] = useState<ProductionJob | null>(null);

  async function loadState() {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      const json = (await res.json()) as {
        ok: boolean;
        data?: StudioDatabase;
        error?: string;
      };
      if (!json.ok || !json.data) {
        setErrorMsg(json.error || "Gagal memuat data studio.");
        return;
      }
      setDb(json.data);
      if (json.data.jobs.length > 0 && !selectedJob) {
        setSelectedJob(json.data.jobs[0]);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Network error");
    }
  }

  useEffect(() => {
    void loadState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleRunPipeline(e: React.FormEvent) {
    e.preventDefault();
    setRunning(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/pipeline/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, niche, topic }),
      });

      const json = (await res.json()) as {
        ok: boolean;
        job?: ProductionJob;
        data?: StudioDatabase;
        error?: string;
      };

      if (!json.ok || !json.data) {
        setErrorMsg(json.error || "Eksekusi pipeline gagal.");
        return;
      }

      setDb(json.data);
      if (json.job) {
        setSelectedJob(json.job);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal memanggil API pipeline.");
    } finally {
      setRunning(false);
    }
  }

  const activeJob = selectedJob || db?.jobs[0] || null;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800 bg-zinc-900/70 px-6 py-4">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <span className="rounded border border-red-600/40 bg-red-600/20 px-2.5 py-0.5 text-xs font-semibold tracking-wider text-red-400">
                N3ON // AGENT OPS
              </span>
              <h1 className="text-xl font-bold tracking-tight text-white">
                Studio Command Center
              </h1>
            </div>
            <p className="mt-1 text-sm text-zinc-400">
              Orkestrasi Karyawan AI untuk produksi naskah, prompt visual, dan voiceover TikTok &amp; YouTube.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-right">
            <div className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2">
              <div className="text-[11px] uppercase text-zinc-500">Total Job</div>
              <div className="text-base font-bold text-white">{db?.stats.totalRuns ?? 0}</div>
            </div>
            <div className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2">
              <div className="text-[11px] uppercase text-zinc-500">Avg QA</div>
              <div className="text-base font-bold text-red-400">
                {db?.stats.avgQualityScore ?? 0}
              </div>
            </div>
            <div className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2">
              <div className="text-[11px] uppercase text-zinc-500">Audio Aset</div>
              <div className="text-base font-bold text-zinc-200">
                {db?.stats.totalAudioAssets ?? 0}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-6 py-6">
        {errorMsg && (
          <div className="rounded-lg border border-red-500/50 bg-red-950/50 px-4 py-3 text-sm text-red-200">
            {errorMsg}
          </div>
        )}

        <form
          onSubmit={handleRunPipeline}
          className="grid grid-cols-1 gap-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 md:grid-cols-12"
        >
          <div className="md:col-span-3">
            <label className="mb-1 block text-xs font-medium text-zinc-400">Channel</label>
            <input
              type="text"
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
              required
            />
          </div>

          <div className="md:col-span-3">
            <label className="mb-1 block text-xs font-medium text-zinc-400">Niche / Gaya</label>
            <input
              type="text"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
              required
            />
          </div>

          <div className="md:col-span-4">
            <label className="mb-1 block text-xs font-medium text-zinc-400">Topik Konten</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
              required
            />
          </div>

          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              disabled={running}
              className="w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {running ? "MENJALANKAN..." : "JALANKAN PIPELINE"}
            </button>
          </div>
        </form>

        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Tim Karyawan AI ({db?.agents.length ?? 6} Agent)
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(db?.agents ?? []).map((agent) => (
              <div
                key={agent.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase text-red-400">
                      {agent.department}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                        agent.status === "RUNNING"
                          ? "border border-amber-500/40 bg-amber-500/20 text-amber-300"
                          : agent.status === "ERROR"
                          ? "border border-red-500/40 bg-red-500/20 text-red-300"
                          : "border border-zinc-700 bg-zinc-800 text-zinc-300"
                      }`}
                    >
                      {agent.status}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-white">{agent.name}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">{agent.description}</p>
                </div>

                <div className="flex items-center justify-between border-t border-zinc-800/80 pt-2.5 text-xs text-zinc-400">
                  <span>
                    Engine: <strong className="text-zinc-200">{agent.engine}</strong>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
                Hasil Produksi Terbaru
              </h2>
              {db && db.jobs.length > 0 && (
                <select
                  value={activeJob?.id || ""}
                  onChange={(e) => {
                    const found = db.jobs.find((j) => j.id === e.target.value) || null;
                    setSelectedJob(found);
                  }}
                  className="rounded border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-200"
                >
                  {db.jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.channel} — {j.topic.slice(0, 28)}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {!activeJob ? (
              <p className="text-sm text-zinc-500">
                Belum ada job produksi. Klik &ldquo;JALANKAN PIPELINE&rdquo; di atas buat nyetak naskah dan aset pertama.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded bg-zinc-800 px-2.5 py-1 text-zinc-200">
                    Channel: <strong>{activeJob.channel}</strong>
                  </span>
                  <span className="rounded bg-zinc-800 px-2.5 py-1 text-zinc-200">
                    QA Score: <strong>{activeJob.qualityScore}/100</strong>
                  </span>
                  <span className="rounded bg-zinc-800 px-2.5 py-1 text-zinc-300">
                    Status: <strong>{activeJob.status}</strong>
                  </span>
                </div>

                <div>
                  <div className="mb-1 text-xs font-semibold text-zinc-400">Naskah Narasi</div>
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-sm leading-relaxed text-zinc-100">
                    {activeJob.scriptText}
                  </div>
                </div>

                <div>
                  <div className="mb-1 text-xs font-semibold text-zinc-400">
                    Prompt Visual per Scene
                  </div>
                  <ul className="space-y-1.5">
                    {activeJob.visualPrompts.map((vp, idx) => (
                      <li
                        key={idx}
                        className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-xs text-zinc-300"
                      >
                        Scene {idx + 1}: {vp}
                      </li>
                    ))}
                  </ul>
                </div>

                {activeJob.audioFileUrl && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-400">Audio Voiceover</span>
                      <a
                        href={activeJob.audioFileUrl}
                        download={activeJob.audioFilename}
                        className="rounded bg-zinc-800 px-2.5 py-1 text-xs font-medium text-red-400 hover:bg-zinc-700"
                      >
                        Download {activeJob.audioFilename}
                      </a>
                    </div>
                    <audio controls src={activeJob.audioFileUrl} className="w-full" />
                  </div>
                )}

                <p className="text-xs text-zinc-400">{activeJob.qualityNotes}</p>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 lg:col-span-5">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-zinc-300">
              Log Aktivitas Sistem
            </h2>
            <div className="max-h-[460px] space-y-2.5 overflow-y-auto pr-1">
              {(db?.logs ?? []).map((log) => (
                <div
                  key={log.id}
                  className="rounded-lg border border-zinc-800/90 bg-zinc-950 p-3 text-xs"
                >
                  <div className="flex items-center justify-between text-[11px] text-zinc-500">
                    <span className="font-semibold text-red-400">{log.actor}</span>
                    <span>{new Date(log.timestamp).toLocaleTimeString("id-ID")}</span>
                  </div>
                  <p className="mt-1 text-zinc-300">{log.message}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

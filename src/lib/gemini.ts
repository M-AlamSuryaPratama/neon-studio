export interface ScriptAndVisualResult {
  scriptText: string;
  visualPrompts: string[];
  usedFallback: boolean;
  note: string;
}

export async function generateScriptAndVisuals(params: {
  channel: string;
  niche: string;
  topic: string;
}): Promise<ScriptAndVisualResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";

  const prompt = [
    `Kamu adalah AI produser konten pendek (TikTok/YouTube Shorts) untuk channel "${params.channel}" dengan niche "${params.niche}".`,
    `Topik: "${params.topic}".`,
    `Kembalikan HANYA JSON valid tanpa markdown fence dengan struktur persis:`,
    `{"scriptText":"narasi 45-70 detik bahasa Indonesia yang tajam, hook kuat di 3 detik pertama, tanpa simbol aneh","visualPrompts":["prompt visual adegan 1 bahasa inggris","prompt visual adegan 2 bahasa inggris","prompt visual adegan 3 bahasa inggris"]}`,
  ].join("\n");

  if (!apiKey) {
    return buildLocalFallback(
      params,
      "GEMINI_API_KEY belum diset di Environment Variables; memakai generator naskah lokal."
    );
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return buildLocalFallback(
        params,
        `Gemini API HTTP ${res.status} (${errText.slice(0, 100)}); pakai fallback lokal.`
      );
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    const parsed = JSON.parse(cleaned) as {
      scriptText?: string;
      visualPrompts?: string[];
    };

    if (!parsed.scriptText || !Array.isArray(parsed.visualPrompts) || parsed.visualPrompts.length === 0) {
      return buildLocalFallback(params, "Format JSON Gemini tidak lengkap; pakai fallback lokal.");
    }

    return {
      scriptText: parsed.scriptText.trim(),
      visualPrompts: parsed.visualPrompts.map((item) => String(item).trim()).filter(Boolean),
      usedFallback: false,
      note: `Generated via ${model}`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "unknown error";
    return buildLocalFallback(params, `Gagal koneksi ke Gemini (${msg}); pakai fallback lokal.`);
  }
}

function buildLocalFallback(
  params: { channel: string; niche: string; topic: string },
  note: string
): ScriptAndVisualResult {
  const scriptText = [
    `Jangan skip tiga detik pertama kalau lu ngikutin ${params.channel}.`,
    `Hari ini kita bahas ${params.topic} di jalur ${params.niche}.`,
    `Banyak yang mengira ini cuma kebetulan biasa, sampai polanya mulai berulang di jam-jam sunyi.`,
    `Perhatiin detail kecilnya, catat waktunya, dan jangan pernah anggap remeh tanda pertama.`,
    `Tulis di komentar menurut lu ini beneran kejadian atau cuma sugesti, lalu follow buat episode berikutnya.`,
  ].join(" ");

  const visualPrompts = [
    `Dark moody cinematic vertical shot representing ${params.topic} in ${params.niche} style, dramatic rim light, high contrast, 4k photorealistic`,
    `Atmospheric low-key environment shot exploring ${params.topic}, mist and shadows, 35mm lens grain, suspenseful tone`,
    `Close-up silhouette detail related to ${params.topic}, deep crimson and charcoal color grading, clean vertical framing`,
  ];

  return {
    scriptText,
    visualPrompts,
    usedFallback: true,
    note,
  };
}

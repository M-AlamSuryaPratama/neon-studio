export interface GeneratedPackage {
  scriptText: string;
  visualPrompts: string[];
  source: string;
  usedFallback: boolean;
}

const CANDIDATE_MODELS = [
  process.env.GEMINI_MODEL?.trim(),
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
].filter((m): m is string => Boolean(m));

function buildFallbackPackage(
  channel: string,
  niche: string,
  topic: string,
  reason: string
): GeneratedPackage {
  const cleanChannel = channel.trim() || "ANIMISTERI";
  const cleanNiche = niche.trim() || "Horor & Dark Cinematic";
  const cleanTopic = topic.trim() || "Suara ketukan pintu jam 02:30 di tepi hutan";

  const scriptText = `Jangan skip tiga detik pertama kalau lu ngikutin ${cleanChannel}. Hari ini kita bahas ${cleanTopic} di jalur ${cleanNiche}. Banyak yang mengira ini cuma kebetulan biasa, sampai polanya mulai berulang di jam-jam sunyi. Perhatin detail kecilnya, catat waktunya, dan jangan pernah anggap remeh tanda pertama. Tulis di komentar menurut lu ini beneran kejadian atau cuma sugesti, lalu follow buat episode berikutnya.`;

  const visualPrompts = [
    `Dark moody cinematic vertical shot representing ${cleanTopic} in ${cleanNiche} style, dramatic rim light, high contrast, 4k photorealistic`,
    `Atmospheric low-key environment shot exploring ${cleanTopic}, mist and shadows, slow lens grain, suspenseful tone`,
    `Close-up silhouette detail related to ${cleanTopic}, deep crimson and charcoal color grading, clean vertical framing`,
  ];

  return {
    scriptText,
    visualPrompts,
    source: `fallback lokal (${reason})`,
    usedFallback: true,
  };
}

export async function generateScriptAndVisuals(params: {
  channel: string;
  niche: string;
  topic: string;
}): Promise<GeneratedPackage> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const { channel, niche, topic } = params;

  if (!apiKey) {
    return buildFallbackPackage(channel, niche, topic, "GEMINI_API_KEY belum diisi");
  }

  const prompt = [
    `Kamu adalah produser konten pendek (TikTok & YouTube Shorts) untuk channel "${channel}" dengan niche "${niche}".`,
    `Buat paket konten bahasa Indonesia berdasarkan topik: "${topic}".`,
    `Balas HANYA dalam JSON valid dengan format persis:`,
    `{"scriptText":"...","visualPrompts":["scene 1","scene 2","scene 3"]}`,
    `Aturan: scriptText sekitar 55-80 kata (hook tajam, narasi menegangkan, CTA singkat). visualPrompts tepat 3 prompt visual bahasa Inggris bergaya gelap/sinematik.`,
  ].join("\n");

  const errors: string[] = [];

  for (const model of CANDIDATE_MODELS) {
    try {
      const endpoint = `[https://generativelanguage.googleapis.com/v1beta/models/$](https://generativelanguage.googleapis.com/v1beta/models/$){encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.75,
            responseMimeType: "application/json",
          },
        }),
      });

      const rawText = await res.text();
      if (!res.ok) {
        errors.push(`${model}: HTTP ${res.status}`);
        continue;
      }

      const parsedApi = JSON.parse(rawText) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };

      const contentText =
        parsedApi.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
      if (!contentText) {
        errors.push(`${model}: respons kosong`);
        continue;
      }

      const cleanedJson = contentText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```$/i, "")
        .trim();

      const generated = JSON.parse(cleanedJson) as {
        scriptText?: string;
        visualPrompts?: string[];
      };

      if (
        typeof generated.scriptText === "string" &&
        generated.scriptText.trim().length > 0 &&
        Array.isArray(generated.visualPrompts) &&
        generated.visualPrompts.length > 0
      ) {
        return {
          scriptText: generated.scriptText.trim(),
          visualPrompts: generated.visualPrompts
            .map((v) => String(v).trim())
            .filter(Boolean)
            .slice(0, 3),
          source: model,
          usedFallback: false,
        };
      }

      errors.push(`${model}: format JSON tidak sesuai`);
    } catch (err) {
      errors.push(`${model}: ${err instanceof Error ? err.message : "error"}`);
    }
  }

  return buildFallbackPackage(
    channel,
    niche,
    topic,
    errors.slice(-2).join(" | ") || "semua model gagal"
  );
}

export const generateContentPackage = generateScriptAndVisuals;

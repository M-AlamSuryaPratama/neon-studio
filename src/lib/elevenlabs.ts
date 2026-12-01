export interface VoiceSynthesisResult {
  audioDataUrl: string;
  filename: string;
  format: "mp3" | "wav";
  usedFallback: boolean;
  note: string;
}

function createSilentWavBuffer(durationSeconds = 2, sampleRate = 16000): Buffer {
  const numSamples = durationSeconds * sampleRate;
  const byteRate = sampleRate * 2;
  const blockAlign = 2;
  const dataSize = numSamples * blockAlign;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  return buffer;
}

export async function synthesizeVoiceover(params: {
  jobId: string;
  text: string;
}): Promise<VoiceSynthesisResult> {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  const voiceId = process.env.ELEVENLABS_VOICE_ID?.trim() || "21m00Tcm4TlvDq8ikWAM";

  if (!apiKey) {
    const wavBuf = createSilentWavBuffer(2, 16000);
    return {
      audioDataUrl: `data:audio/wav;base64,${wavBuf.toString("base64")}`,
      filename: `${params.jobId}.wav`,
      format: "wav",
      usedFallback: true,
      note: "ELEVENLABS_API_KEY belum diset; audio WAV fallback dibuat otomatis.",
    };
  }

  try {
    const endpoint = `[https://api.elevenlabs.io/v1/text-to-speech/$](https://api.elevenlabs.io/v1/text-to-speech/$){encodeURIComponent(voiceId)}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "xi-api-key": apiKey,
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text: params.text.slice(0, 2500),
        model_id: "eleven_multilingual_v2",
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      const wavBuf = createSilentWavBuffer(2, 16000);
      return {
        audioDataUrl: `data:audio/wav;base64,${wavBuf.toString("base64")}`,
        filename: `${params.jobId}.wav`,
        format: "wav",
        usedFallback: true,
        note: `ElevenLabs HTTP ${res.status} (${errText.slice(0, 90)}); pakai WAV fallback.`,
      };
    }

    const arrayBuffer = await res.arrayBuffer();
    const audioBuffer = Buffer.from(arrayBuffer);

    return {
      audioDataUrl: `data:audio/mpeg;base64,${audioBuffer.toString("base64")}`,
      filename: `${params.jobId}.mp3`,
      format: "mp3",
      usedFallback: false,
      note: `Audio MP3 dihasilkan via ElevenLabs (voice: ${voiceId}).`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "unknown error";
    const wavBuf = createSilentWavBuffer(2, 16000);
    return {
      audioDataUrl: `data:audio/wav;base64,${wavBuf.toString("base64")}`,
      filename: `${params.jobId}.wav`,
      format: "wav",
      usedFallback: true,
      note: `ElevenLabs error (${msg}); pakai WAV fallback.`,
    };
  }
}

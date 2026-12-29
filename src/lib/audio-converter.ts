export interface AudioConvertOptions {
  kbps?: number;
  trimLeadingSilence?: boolean;
  onProgress?: (percent: number) => void;
}

export interface AudioConvertResult {
  file: File;
  originalBytes: number;
  convertedBytes: number;
  trimmedSeconds: number;
  durationSeconds: number;
}

function floatToInt16(input: Float32Array, start: number, end: number): Int16Array {
  const length = Math.max(0, end - start);
  const output = new Int16Array(length);
  for (let i = 0; i < length; i++) {
    const sample = Math.max(-1, Math.min(1, input[start + i] ?? 0));
    output[i] = sample < 0 ? Math.round(sample * 0x8000) : Math.round(sample * 0x7fff);
  }
  return output;
}

function findLeadingSilenceEnd(
  channels: Float32Array[],
  sampleRate: number,
  threshold = 0.012
): number {
  const totalSamples = channels[0]?.length ?? 0;
  if (totalSamples === 0) return 0;

  // Batas maksimal pemotongan hening awal: 15 detik
  const maxScan = Math.min(totalSamples, Math.floor(sampleRate * 15));
  let firstAudibleIndex = 0;

  for (let i = 0; i < maxScan; i++) {
    let peak = 0;
    for (let ch = 0; ch < channels.length; ch++) {
      const val = Math.abs(channels[ch]?.[i] ?? 0);
      if (val > peak) peak = val;
    }
    if (peak >= threshold) {
      firstAudibleIndex = i;
      break;
    }
  }

  // Sisakan 40ms sebelum nada pertama agar transien awal tetap halus
  const leadPadding = Math.floor(sampleRate * 0.04);
  const trimmedIndex = Math.max(0, firstAudibleIndex - leadPadding);

  // Hanya potong jika hening awal >= 0.25 detik
  if (trimmedIndex < Math.floor(sampleRate * 0.25)) {
    return 0;
  }

  return trimmedIndex;
}

function yieldToBrowser(): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, 0);
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Mengonversi file audio (MP3/M4A/WAV/OGG) langsung di browser menjadi
 * MP3 128 kbps tanpa metadata/artwork berat + opsional potong hening awal.
 */
export async function convertAudioToMp3128(
  sourceFile: File,
  options: AudioConvertOptions = {}
): Promise<AudioConvertResult> {
  const kbps = options.kbps ?? 128;
  const trimLeadingSilence = options.trimLeadingSilence ?? true;
  const onProgress = options.onProgress;

  onProgress?.(5);

  const arrayBuffer = await sourceFile.arrayBuffer();
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;

  if (!AudioCtx) {
    throw new Error("Browser ini tidak mendukung Web Audio API untuk konversi.");
  }

  const audioCtx = new AudioCtx();
  let audioBuffer: AudioBuffer;
  try {
    audioBuffer = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
  } finally {
    await audioCtx.close().catch(() => {});
  }

  onProgress?.(18);

  const numChannels = Math.min(2, Math.max(1, audioBuffer.numberOfChannels));
  const sampleRate = audioBuffer.sampleRate;
  const channelData: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch++) {
    channelData.push(audioBuffer.getChannelData(ch));
  }

  const startIndex = trimLeadingSilence
    ? findLeadingSilenceEnd(channelData, sampleRate)
    : 0;
  const totalSamples = audioBuffer.length;
  const trimmedSeconds = startIndex / sampleRate;

  const leftPcm = floatToInt16(channelData[0]!, startIndex, totalSamples);
  const rightPcm =
    numChannels === 2
      ? floatToInt16(channelData[1]!, startIndex, totalSamples)
      : null;

  onProgress?.(25);

  const lameModule = await import("@breezystack/lamejs");
  const Mp3EncoderCtor = lameModule.Mp3Encoder;
  const encoder = new Mp3EncoderCtor(numChannels, sampleRate, kbps);

  const blockSize = 1152;
  const mp3Chunks: BlobPart[] = [];
  const sampleLength = leftPcm.length;
  let blocksSinceYield = 0;

  for (let i = 0; i < sampleLength; i += blockSize) {
    const leftChunk = leftPcm.subarray(i, i + blockSize);
    const encoded = rightPcm
      ? encoder.encodeBuffer(leftChunk, rightPcm.subarray(i, i + blockSize))
      : encoder.encodeBuffer(leftChunk);

    if (encoded.length > 0) {
      mp3Chunks.push(new Uint8Array(encoded));
    }

    blocksSinceYield += 1;
    if (blocksSinceYield >= 48) {
      blocksSinceYield = 0;
      const pct = 25 + Math.round((i / Math.max(1, sampleLength)) * 70);
      onProgress?.(Math.min(95, pct));
      await yieldToBrowser();
    }
  }

  const flushed = encoder.flush();
  if (flushed.length > 0) {
    mp3Chunks.push(new Uint8Array(flushed));
  }

  onProgress?.(100);

  const mp3Blob = new Blob(mp3Chunks, { type: "audio/mpeg" });
  const baseName = sourceFile.name
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "wedding-music";

  const convertedFile = new File([mp3Blob], `${baseName}-${kbps}kbps.mp3`, {
    type: "audio/mpeg",
    lastModified: Date.now(),
  });

  return {
    file: convertedFile,
    originalBytes: sourceFile.size,
    convertedBytes: convertedFile.size,
    trimmedSeconds,
    durationSeconds: sampleLength / sampleRate,
  };
}

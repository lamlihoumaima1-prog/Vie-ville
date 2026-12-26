export const MAX_VIDEO_DURATION_SECONDS = 30;
export const MAX_RAW_VIDEO_SELECT_BYTES = 50 * 1024 * 1024;
export const MAX_DIRECT_UPLOAD_BYTES = 4 * 1024 * 1024;
export const MAX_SERVER_UPLOAD_BYTES = 10 * 1024 * 1024;

export interface PreparedVideoResult {
  blob: Blob;
  ext: 'mp4' | 'webm' | 'mov' | 'm4v' | 'ogg';
  durationSec: number;
  wasCompressed: boolean;
}

export function pickSupportedRecorderMimeType(): {
  mimeType: string;
  ext: 'mp4' | 'webm';
} {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/webm', ext: 'webm' };
  }
  const candidates: Array<{ mimeType: string; ext: 'mp4' | 'webm' }> = [
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
    { mimeType: 'video/mp4;codecs=avc1,mp4a', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
  ];
  for (const item of candidates) {
    if (MediaRecorder.isTypeSupported(item.mimeType)) {
      return item;
    }
  }
  return { mimeType: '', ext: 'webm' };
}

function getExtFromFile(file: File | Blob): 'mp4' | 'webm' | 'mov' | 'm4v' | 'ogg' {
  const name = file instanceof File ? file.name.toLowerCase() : '';
  if (name.endsWith('.mp4')) return 'mp4';
  if (name.endsWith('.mov')) return 'mov';
  if (name.endsWith('.m4v')) return 'm4v';
  if (name.endsWith('.ogg') || name.endsWith('.ogv')) return 'ogg';
  if (name.endsWith('.webm')) return 'webm';
  const type = (file.type || '').toLowerCase();
  if (type.includes('mp4')) return 'mp4';
  if (type.includes('quicktime')) return 'mov';
  if (type.includes('ogg')) return 'ogg';
  return 'webm';
}

export async function inspectVideoMetadata(
  fileOrBlob: Blob
): Promise<{ durationSec: number; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(fileOrBlob);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    const cleanup = () => {
      URL.revokeObjectURL(url);
      video.removeAttribute('src');
      video.load();
    };

    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error('INVALID_VIDEO'));
    }, 8000);

    video.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const durationSec = Number.isFinite(video.duration) ? video.duration : 0;
      const width = video.videoWidth || 720;
      const height = video.videoHeight || 1280;
      cleanup();
      if (durationSec <= 0) {
        reject(new Error('INVALID_VIDEO'));
        return;
      }
      resolve({ durationSec, width, height });
    };

    video.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      reject(new Error('INVALID_VIDEO'));
    };

    video.src = url;
  });
}

async function reencodeVideoCompact(
  file: Blob,
  srcWidth: number,
  srcHeight: number
): Promise<{ blob: Blob; ext: 'mp4' | 'webm' }> {
  const maxDim = 720;
  const scale = Math.min(1, maxDim / Math.max(srcWidth, srcHeight, 1));
  const targetW = Math.max(240, Math.round((srcWidth * scale) / 2) * 2);
  const targetH = Math.max(240, Math.round((srcHeight * scale) / 2) * 2);

  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.src = objectUrl;

  await new Promise<void>((resolve, reject) => {
    video.onloadeddata = () => resolve();
    video.onerror = () => reject(new Error('INVALID_VIDEO'));
  });

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    URL.revokeObjectURL(objectUrl);
    throw new Error('COMPRESS_UNSUPPORTED');
  }

  const canvasStream = canvas.captureStream(24);
  const videoWithCapture = video as HTMLVideoElement & {
    captureStream?: () => MediaStream;
    mozCaptureStream?: () => MediaStream;
  };
  const sourceStream =
    typeof videoWithCapture.captureStream === 'function'
      ? videoWithCapture.captureStream()
      : typeof videoWithCapture.mozCaptureStream === 'function'
        ? videoWithCapture.mozCaptureStream()
        : null;

  if (sourceStream) {
    for (const audioTrack of sourceStream.getAudioTracks()) {
      canvasStream.addTrack(audioTrack);
    }
  }

  const { mimeType, ext } = pickSupportedRecorderMimeType();
  const recorder = new MediaRecorder(canvasStream, {
    ...(mimeType ? { mimeType } : {}),
    videoBitsPerSecond: 600_000,
    audioBitsPerSecond: 64_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  return new Promise((resolve, reject) => {
    let rafId = 0;
    let stopped = false;

    const finish = () => {
      if (stopped) return;
      stopped = true;
      window.cancelAnimationFrame(rafId);
      URL.revokeObjectURL(objectUrl);
      canvasStream.getTracks().forEach((t) => t.stop());
    };

    recorder.onstop = () => {
      finish();
      const outBlob = new Blob(chunks, {
        type: mimeType || (ext === 'mp4' ? 'video/mp4' : 'video/webm'),
      });
      resolve({ blob: outBlob, ext });
    };

    recorder.onerror = () => {
      finish();
      reject(new Error('COMPRESS_FAILED'));
    };

    const drawFrame = () => {
      if (video.paused || video.ended) {
        if (recorder.state === 'recording') {
          recorder.stop();
        }
        return;
      }
      ctx.drawImage(video, 0, 0, targetW, targetH);
      rafId = window.requestAnimationFrame(drawFrame);
    };

    video.onended = () => {
      if (recorder.state === 'recording') {
        recorder.stop();
      }
    };

    recorder.start(250);
    video
      .play()
      .then(() => {
        drawFrame();
        window.setTimeout(() => {
          if (recorder.state === 'recording') {
            video.pause();
            recorder.stop();
          }
        }, (MAX_VIDEO_DURATION_SECONDS + 1) * 1000);
      })
      .catch(() => {
        if (recorder.state === 'recording') recorder.stop();
        finish();
        reject(new Error('COMPRESS_FAILED'));
      });
  });
}

export async function prepareShortLocalVideo(file: File): Promise<PreparedVideoResult> {
  if (!file.type.startsWith('video/')) {
    throw new Error('INVALID_TYPE');
  }
  if (file.size > MAX_RAW_VIDEO_SELECT_BYTES) {
    throw new Error('TOO_LARGE');
  }

  const meta = await inspectVideoMetadata(file);
  if (meta.durationSec > MAX_VIDEO_DURATION_SECONDS + 0.6) {
    throw new Error('TOO_LONG');
  }

  const originalExt = getExtFromFile(file);
  if (file.size <= MAX_DIRECT_UPLOAD_BYTES) {
    return {
      blob: file,
      ext: originalExt,
      durationSec: meta.durationSec,
      wasCompressed: false,
    };
  }

  if (typeof MediaRecorder !== 'undefined') {
    try {
      const compressed = await reencodeVideoCompact(file, meta.width, meta.height);
      if (compressed.blob.size > 0 && compressed.blob.size <= MAX_SERVER_UPLOAD_BYTES) {
        return {
          blob: compressed.blob,
          ext: compressed.ext,
          durationSec: meta.durationSec,
          wasCompressed: true,
        };
      }
    } catch {
      // Fallback check below if original fits within server cap
    }
  }

  if (file.size <= MAX_SERVER_UPLOAD_BYTES) {
    return {
      blob: file,
      ext: originalExt,
      durationSec: meta.durationSec,
      wasCompressed: false,
    };
  }

  throw new Error('TOO_LARGE');
}

export async function uploadShortLocalVideo(
  blob: Blob,
  ext: string,
  idToken: string
): Promise<{ url: string; sizeBytes: number }> {
  const resp = await fetch('/api/videos/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': blob.type || `video/${ext}`,
      'X-Video-Ext': ext,
    },
    body: blob,
  });

  const data = (await resp.json().catch(() => ({}))) as {
    url?: string;
    sizeBytes?: number;
    error?: string;
  };
  if (!resp.ok || !data.url) {
    throw new Error(data.error || 'UPLOAD_FAILED');
  }
  return {
    url: data.url,
    sizeBytes: data.sizeBytes ?? blob.size,
  };
}

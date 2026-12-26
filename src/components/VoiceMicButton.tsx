import { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, Square } from 'lucide-react';
import type { Language } from '../types';
import type { Translations } from '../data/i18n';

interface VoiceMicButtonProps {
  lang: Language;
  t: Translations;
  onTranscript: (text: string) => void;
  onError?: (message: string) => void;
  className?: string;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result ?? '');
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error('READ_AUDIO_FAIL'));
    reader.readAsDataURL(blob);
  });
}

export function VoiceMicButton({
  lang,
  t,
  onTranscript,
  onError,
  className = '',
}: VoiceMicButtonProps) {
  const [status, setStatus] = useState<'idle' | 'recording' | 'transcribing'>('idle');
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const autoStopTimerRef = useRef<number | null>(null);

  const cleanupStream = () => {
    if (autoStopTimerRef.current !== null) {
      window.clearTimeout(autoStopTimerRef.current);
      autoStopTimerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore stop errors on unmount
        }
      }
      cleanupStream();
    };
  }, []);

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
  };

  const handleToggle = async () => {
    if (status === 'transcribing') return;
    if (status === 'recording') {
      stopRecording();
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      onError?.(t.voiceSearchErrMic);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const mimeType = preferredTypes.find((mt) => MediaRecorder.isTypeSupported(mt)) ?? '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const finalMime = recorder.mimeType || mimeType || 'audio/webm';
        const audioBlob = new Blob(chunksRef.current, { type: finalMime });
        cleanupStream();
        recorderRef.current = null;

        if (audioBlob.size < 250) {
          setStatus('idle');
          onError?.(t.voiceSearchErrEmpty);
          return;
        }

        setStatus('transcribing');
        try {
          const audioBase64 = await blobToBase64(audioBlob);
          const response = await fetch('/api/gemini/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64,
              mimeType: finalMime,
              lang,
            }),
          });
          const data = (await response.json()) as { text?: string; error?: string };
          if (!response.ok) {
            throw new Error(data.error || t.errGeneric);
          }
          const transcript = (data.text ?? '').trim();
          if (!transcript) {
            onError?.(t.voiceSearchErrEmpty);
          } else {
            onTranscript(transcript);
          }
        } catch (err) {
          onError?.(err instanceof Error ? err.message : t.errGeneric);
        } finally {
          setStatus('idle');
        }
      };

      recorder.start();
      setStatus('recording');

      // Auto-stop after 8 seconds so short voice searches complete smoothly
      autoStopTimerRef.current = window.setTimeout(() => {
        stopRecording();
      }, 8000);
    } catch {
      cleanupStream();
      setStatus('idle');
      onError?.(t.voiceSearchErrMic);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleToggle()}
      disabled={status === 'transcribing'}
      title={status === 'recording' ? t.voiceSearchStop : t.voiceSearchStart}
      aria-label={status === 'recording' ? t.voiceSearchStop : t.voiceSearchStart}
      className={`h-full px-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
        status === 'recording'
          ? 'bg-rose-600 text-white animate-pulse'
          : status === 'transcribing'
            ? 'bg-indigo-50 text-indigo-700'
            : 'bg-white text-slate-600 hover:text-indigo-700 hover:bg-indigo-50'
      } ${className}`}
    >
      {status === 'transcribing' ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : status === 'recording' ? (
        <Square className="w-3 h-3 fill-current" />
      ) : (
        <Mic className="w-3.5 h-3.5" />
      )}
    </button>
  );
}

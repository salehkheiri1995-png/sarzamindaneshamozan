import React, { useEffect, useRef, useState } from 'react';
import { formatPersianDigits } from '../../shared/curriculum';
import { soundEngine } from '../../lib/sound';
import { Mic, Square, Trash2, Upload, Volume2 } from 'lucide-react';

interface VoiceNoteRecorderProps {
  value: string | null;
  onChange: (audioDataUrl: string | null) => void;
  label?: string;
  compact?: boolean;
}

const MAX_DURATION_SECONDS = 60;
const MAX_AUDIO_BYTES = 1_800_000;

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const type of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(type)) return type;
    } catch {
      // ignore unsupported check
    }
  }
  return '';
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${formatPersianDigits(String(m).padStart(2, '0'))}:${formatPersianDigits(
    String(s).padStart(2, '0')
  )}`;
}

export function VoiceNoteRecorder({
  value,
  onChange,
  label = 'یادداشت صوتی معلم (اختیاری)',
  compact = false,
}: VoiceNoteRecorderProps) {
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const stopResources = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      stopResources();
    };
  }, []);

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    setRecording(false);
    stopResources();
  };

  const startRecording = async () => {
    setErrorMsg(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setErrorMsg(
        'مرورگر شما از ضبط مستقیم صدا پشتیبانی نمی‌کند. می‌توانید فایل صوتی آماده بارگذاری کنید.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = pickSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32000 })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const blobType = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: blobType });
        stopResources();
        setRecording(false);
        if (blob.size === 0) return;
        if (blob.size > MAX_AUDIO_BYTES) {
          setErrorMsg('حجم صدای ضبط‌شده بیش از حد مجاز (۱.۸ مگابایت) است. پیام کوتاه‌تری ضبط کنید.');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            onChange(reader.result);
            soundEngine.playCorrect();
          }
        };
        reader.readAsDataURL(blob);
      };

      recorder.start(250);
      setElapsedSec(0);
      setRecording(true);
      soundEngine.playClick();

      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => {
          const next = prev + 1;
          if (next >= MAX_DURATION_SECONDS) {
            stopRecording();
          }
          return next;
        });
      }, 1000);
    } catch {
      stopResources();
      setRecording(false);
      setErrorMsg(
        'دسترسی به میکروفن داده نشد یا میکروفنی متصل نیست. می‌توانید مجوز میکروفن را فعال کنید یا فایل صوتی بارگذاری نمایید.'
      );
    }
  };

  const handleUploadAudio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    if (!file.type.startsWith('audio/')) {
      setErrorMsg('لطفاً فقط فایل صوتی معتبر (MP3، WebM، M4A یا WAV) انتخاب کنید.');
      return;
    }
    if (file.size > MAX_AUDIO_BYTES) {
      setErrorMsg('حجم فایل صوتی نباید بیشتر از ۱.۸ مگابایت باشد.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result);
        soundEngine.playCorrect();
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className={`rounded-xl border border-[#E5DAC5] bg-[#FBF7EF] ${
        compact ? 'p-2.5 space-y-2' : 'p-3.5 space-y-2.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-800">
          <Mic className="h-3.5 w-3.5 text-teal-700" />
          <span>{label}</span>
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          {!recording ? (
            <button
              type="button"
              onClick={startRecording}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 px-3 py-1.5 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
            >
              <Mic className="h-3.5 w-3.5" />
              <span>{value ? 'ضبط مجدد صدا' : 'ضبط یادداشت صوتی'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer whitespace-nowrap tabular-nums"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>توقف ضبط ({formatSeconds(elapsedSec)} / ۰۱:۰۰)</span>
            </button>
          )}

          {!recording && (
            <label className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 px-2.5 py-1.5 text-xs font-bold text-stone-700 cursor-pointer whitespace-nowrap">
              <Upload className="h-3.5 w-3.5 text-amber-700" />
              <span>بارگذاری صدا</span>
              <input
                type="file"
                accept="audio/webm,audio/mp4,audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/*"
                onChange={handleUploadAudio}
                className="hidden"
              />
            </label>
          )}

          {value && !recording && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onChange(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>حذف صدا</span>
            </button>
          )}
        </div>
      </div>

      {value && !recording && (
        <div className="rounded-lg border border-[#E5DAC5] bg-white px-3 py-2">
          <audio controls src={value} preload="metadata" className="w-full h-9" />
        </div>
      )}

      {errorMsg && <p className="text-[11px] font-semibold text-rose-700">{errorMsg}</p>}
    </div>
  );
}

interface VoiceNotePlayerProps {
  src: string;
  title?: string;
  compact?: boolean;
}

export function VoiceNotePlayer({
  src,
  title = 'یادداشت صوتی معلم',
  compact = false,
}: VoiceNotePlayerProps) {
  return (
    <div
      className={`rounded-xl border border-indigo-200 bg-indigo-50/60 ${
        compact ? 'px-3 py-2 space-y-1.5' : 'px-3.5 py-2.5 space-y-2'
      }`}
    >
      <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-indigo-950">
        <Volume2 className="h-4 w-4 text-indigo-700 shrink-0" />
        <span>{title}</span>
      </p>
      <audio controls src={src} preload="metadata" className="w-full h-9" />
    </div>
  );
}

"use client";

import { useState, useRef, useCallback } from "react";
import {
  Mic, MicOff, Copy, Share2, Bookmark,
  Volume2, Loader2, AlertCircle, CheckCircle2, Youtube, Film, ArrowRight, X,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const SOURCE_LANGUAGES = ["Auto-detect", "English", "Kiswahili"];
const SUGGESTIONS = ["How are you?", "Thank you very much", "Good morning", "Where is the market?", "I am learning Kikuyu"];
type LoadingState = "idle" | "translating" | "listening" | "transcribing" | "youtube" | "video";

export function TranslationCard({ initialText = "" }: { initialText?: string }) {
  const { addSavedPhrase } = useStore();
  const [sourceLang, setSourceLang]         = useState("Auto-detect");
  const mode                                 = "translate";
  const targetLang                           = "Gikuyu";
  const [sourceText, setSourceText]         = useState(initialText);
  const [translatedText, setTranslatedText] = useState("");
  const [localWav, setLocalWav]             = useState<string | null>(null);
  const [isSaved, setIsSaved]               = useState(false);
  const [loadingState, setLoadingState]     = useState<LoadingState>("idle");
  const [error, setError]                   = useState<string | null>(null);
  const [copiedSource, setCopiedSource]     = useState(false);
  const [copiedTarget, setCopiedTarget]     = useState(false);
  const [youtubeUrl, setYoutubeUrl]         = useState("");
  const [showYoutube, setShowYoutube]       = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef   = useRef<Blob[]>([]);
  const videoInputRef    = useRef<HTMLInputElement | null>(null);
  const isRecording      = loadingState === "listening";
  const isBusy           = loadingState !== "idle";

  const clearError = () => setError(null);

  // ─── Translate ────────────────────────────────────────────────────────────
  const handleTranslate = useCallback(async () => {
    if (!sourceText.trim()) { setError("Please enter some text to translate."); return; }
    clearError();
    setLoadingState("translating");
    setTranslatedText("");
    setIsSaved(false);

    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: sourceText.trim(),
          sourceLang: sourceLang === "Kiswahili" ? "sw" : "en",
          mode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Translation failed.");
      setTranslatedText(data.translation ?? "");
      setLocalWav(data.wav ?? null);  // set local WAV if returned
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Translation failed.");
    } finally {
      setLoadingState("idle");
    }
  }, [sourceText, sourceLang]);

  // ─── Video Upload ─────────────────────────────────────────────────────────
  const handleVideoUpload = useCallback(async (file: File) => {
    if (!file) return;
    clearError();
    setLoadingState("video");
    setSourceText(""); setTranslatedText("");
    try {
      const form = new FormData();
      form.append("video", file);
      const res  = await fetch("/api/video-transcript", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Video transcription failed.");
      setSourceText(data.transcript);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Video transcription failed.");
    } finally {
      setLoadingState("idle");
      if (videoInputRef.current) videoInputRef.current.value = "";
    }
  }, []);

  // ─── YouTube ──────────────────────────────────────────────────────────────
  const handleYoutubeTranscribe = useCallback(async () => {
    if (!youtubeUrl.trim()) { setError("Please enter a YouTube URL."); return; }
    clearError();
    setLoadingState("youtube");
    setSourceText(""); setTranslatedText("");
    try {
      const res  = await fetch("/api/youtube-transcript", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ youtubeUrl: youtubeUrl.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to get transcript.");
      setSourceText(data.transcript);
      setShowYoutube(false);
      setYoutubeUrl("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "YouTube transcription failed.");
    } finally {
      setLoadingState("idle");
    }
  }, [youtubeUrl]);

  // ─── Voice Input ──────────────────────────────────────────────────────────
  const handleMicClick = useCallback(async () => {
    if (isRecording) { mediaRecorderRef.current?.stop(); return; }
    clearError();
    try {
      const stream        = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current   = [];
      mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        setLoadingState("transcribing");
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        try {
          const formData = new FormData();
          formData.append("audio", blob, "recording.webm");
          const res  = await fetch("/api/transcribe", { method: "POST", body: formData });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Transcription failed.");
          setSourceText(data.transcript ?? data.text);
          setIsSaved(false);
        } catch (err: unknown) {
          setError(err instanceof Error ? err.message : "Transcription failed.");
        } finally { setLoadingState("idle"); }
      };
      mediaRecorder.start();
      setLoadingState("listening");
    } catch {
      setError("Microphone access was denied.");
      setLoadingState("idle");
    }
  }, [isRecording]);

  // ─── Save / Copy ──────────────────────────────────────────────────────────
  const handleSave = () => {
    if (!translatedText || isSaved) return;
    addSavedPhrase({ sourceText, translatedText, sourceLang, targetLang });
    setIsSaved(true);
  };
  const handleCopySource = () => {
    if (!sourceText) return;
    navigator.clipboard.writeText(sourceText);
    setCopiedSource(true);
    setTimeout(() => setCopiedSource(false), 2000);
  };
  const handleCopyTarget = () => {
    if (!translatedText) return;
    navigator.clipboard.writeText(translatedText);
    setCopiedTarget(true);
    setTimeout(() => setCopiedTarget(false), 2000);
  };

  const micLabel = loadingState === "listening" ? "Listening..." : loadingState === "transcribing" ? "Transcribing..." : "Voice Input";

  const iconBtn =
    "inline-flex h-11 w-11 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-35 dark:text-slate-400 dark:hover:bg-slate-700/60 dark:hover:text-white";

  const speak = () => {
    if (!translatedText) return;
    if (localWav) {
      const audio = new Audio(localWav);
      audio.play().catch(() => {
        window.location.href = `/speak?q=${encodeURIComponent(translatedText)}`;
      });
    } else {
      window.location.href = `/speak?q=${encodeURIComponent(translatedText)}`;
    }
  };

  return (
    <section aria-label="Translator" className="w-full">
      {/* Language bar */}
      <div className="flex items-center gap-2 rounded-t-3xl border border-b-0 border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
        <div role="tablist" aria-label="Source language" className="flex flex-1 flex-wrap items-center gap-1">
          {SOURCE_LANGUAGES.map((lang) => (
            <button
              key={lang}
              role="tab"
              aria-selected={sourceLang === lang}
              onClick={() => { setSourceLang(lang); setIsSaved(false); }}
              disabled={isBusy}
              className={cn(
                "relative h-11 rounded-full px-4 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:opacity-50",
                sourceLang === lang
                  ? "bg-primary-100 text-primary-700 dark:bg-primary-500/20 dark:text-primary-300"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              )}
            >
              {lang === "Auto-detect" ? "Detect language" : lang}
            </button>
          ))}
        </div>
        <ArrowRight size={18} className="hidden shrink-0 text-slate-400 sm:block" aria-hidden="true" />
        <div className="hidden h-11 flex-1 items-center justify-end rounded-full bg-primary-100 px-4 text-sm font-semibold text-primary-700 dark:bg-primary-500/20 dark:text-primary-300 sm:flex sm:justify-center">
          Gĩkũyũ
        </div>
      </div>

      {/* YouTube Input Panel */}
      {showYoutube && (
        <div className="flex items-center gap-3 border-x border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-900/60">
          <Youtube size={18} className="shrink-0 text-red-500" aria-hidden="true" />
          <input
            type="url"
            placeholder="Paste a YouTube link…"
            aria-label="YouTube URL"
            value={youtubeUrl}
            onChange={e => setYoutubeUrl(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleYoutubeTranscribe()}
            disabled={isBusy}
            className="flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
          />
          <button
            onClick={handleYoutubeTranscribe}
            disabled={isBusy || !youtubeUrl.trim()}
            className="h-10 shrink-0 rounded-full bg-primary-600 px-4 text-xs font-bold text-white hover:bg-primary-700 disabled:opacity-50"
          >
            {loadingState === "youtube" ? <Loader2 size={14} className="animate-spin" /> : "Get transcript"}
          </button>
          <button onClick={() => setShowYoutube(false)} aria-label="Close YouTube panel" className={iconBtn}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div role="alert" className="flex items-start gap-3 border-x border-red-100 bg-red-50 px-5 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
          <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span className="flex-1">{error}</span>
          <button onClick={clearError} aria-label="Dismiss error" className="shrink-0 text-red-400 hover:text-red-600">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Two panels */}
      <div className="grid grid-cols-1 overflow-hidden rounded-b-3xl border border-slate-200 dark:border-slate-800 md:grid-cols-2">
        {/* Source */}
        <div className="relative flex min-h-[260px] flex-col bg-white p-5 dark:bg-slate-900 md:min-h-[320px] md:border-r md:border-slate-200 md:dark:border-slate-800">
          <textarea
            aria-label="Text to translate"
            maxLength={5000}
            className="min-h-[170px] w-full flex-1 resize-none bg-transparent pr-10 text-2xl leading-snug text-slate-900 outline-none placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-600"
            placeholder={
              loadingState === "transcribing" ? "Transcribing audio…" :
              loadingState === "youtube"      ? "Fetching YouTube transcript…" :
              "Enter text"
            }
            value={sourceText}
            onChange={e => { setSourceText(e.target.value); setIsSaved(false); clearError(); setLocalWav(null); }}
            onKeyDown={e => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); handleTranslate(); }
            }}
            disabled={isBusy}
          />
          {sourceText && (
            <button
              onClick={() => { setSourceText(""); setTranslatedText(""); setLocalWav(null); setIsSaved(false); clearError(); }}
              aria-label="Clear text"
              className={cn(iconBtn, "absolute right-3 top-3")}
            >
              <X size={18} />
            </button>
          )}

          {!sourceText && (
            <div className="mb-3 flex flex-wrap gap-2">
              {SUGGESTIONS.map((t) => (
                <button
                  key={t}
                  onClick={() => { setSourceText(t); setIsSaved(false); clearError(); }}
                  className="h-9 rounded-full border border-slate-200 px-4 text-sm text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {t}
                </button>
              ))}
            </div>
          )}

          <div className="mt-2 flex items-center justify-between">
            <div className="flex items-center">
              <button onClick={handleMicClick}
                disabled={loadingState === "translating" || loadingState === "transcribing"}
                title={micLabel} aria-label={micLabel}
                className={cn(iconBtn, isRecording && "animate-pulse bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400")}>
                {loadingState === "transcribing" ? <Loader2 size={20} className="animate-spin" /> : isRecording ? <MicOff size={20} /> : <Mic size={20} />}
              </button>
              <button onClick={() => setShowYoutube(v => !v)} disabled={isBusy}
                title="Transcribe from YouTube" aria-label="Transcribe from YouTube"
                className={cn(iconBtn, showYoutube && "bg-red-50 text-red-600 dark:bg-red-900/30")}>
                {loadingState === "youtube" ? <Loader2 size={20} className="animate-spin" /> : <Youtube size={20} />}
              </button>
              <input ref={videoInputRef} type="file" accept="video/*,.mp4,.mov,.avi,.mkv,.webm" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleVideoUpload(f); }} />
              <button onClick={() => videoInputRef.current?.click()} disabled={isBusy}
                title="Upload video to transcribe" aria-label="Upload video to transcribe" className={iconBtn}>
                {loadingState === "video" ? <Loader2 size={20} className="animate-spin" /> : <Film size={20} />}
              </button>
              <button onClick={handleCopySource} disabled={!sourceText.trim()}
                title="Copy source text" aria-label="Copy source text"
                className={cn(iconBtn, copiedSource && "text-green-600")}>
                {copiedSource ? <CheckCircle2 size={18} /> : <Copy size={18} />}
              </button>
            </div>
            <p className="text-xs tabular-nums text-slate-400">{sourceText.length} / 5000</p>
          </div>
        </div>

        {/* Translation */}
        <div className="relative flex min-h-[260px] flex-col bg-slate-50 p-5 dark:bg-slate-950/60 md:min-h-[320px]">
          <div
            aria-live="polite"
            className="min-h-[170px] flex-1 text-2xl leading-snug text-slate-900 dark:text-white"
          >
            {loadingState === "translating" ? (
              <div className="flex items-center gap-3 text-slate-400">
                <Loader2 size={22} className="shrink-0 animate-spin text-primary-500" aria-hidden="true" />
                <span className="text-base">Translating…</span>
              </div>
            ) : translatedText ? (
              <p>{translatedText}</p>
            ) : (
              <p className="text-slate-400 dark:text-slate-600">Translation</p>
            )}
          </div>

          <div className="mt-2 flex items-center justify-between">
            <div className="flex items-center">
              <button onClick={speak} disabled={!translatedText}
                title={localWav ? "Play audio" : "Listen"} aria-label={localWav ? "Play audio" : "Listen"}
                className={iconBtn}>
                <Volume2 size={20} />
              </button>
              <button onClick={handleCopyTarget} disabled={!translatedText}
                title="Copy translation" aria-label="Copy translation"
                className={cn(iconBtn, copiedTarget && "text-green-600")}>
                {copiedTarget ? <CheckCircle2 size={18} /> : <Copy size={18} />}
              </button>
              <button
                onClick={() => { if (translatedText && navigator.share) navigator.share({ title: "Gikuyu Translation", text: translatedText }); }}
                disabled={!translatedText} title="Share translation" aria-label="Share translation" className={iconBtn}>
                <Share2 size={18} />
              </button>
            </div>
            <button onClick={handleSave} disabled={!translatedText || isSaved}
              title={isSaved ? "Phrase saved" : "Save phrase"} aria-label={isSaved ? "Phrase saved" : "Save phrase"}
              className={cn(iconBtn, isSaved && "text-primary-600 dark:text-primary-400")}>
              <Bookmark size={18} className={isSaved ? "fill-current" : ""} />
            </button>
          </div>
        </div>
      </div>

      {/* Status + Translate */}
      <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
        <div className="min-h-[20px] text-sm text-slate-500" aria-live="polite">
          {loadingState === "listening" && (
            <span className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-red-500" />
              Recording… tap the mic again to stop.
            </span>
          )}
          {loadingState === "transcribing" && <span className="flex items-center gap-2"><Loader2 size={13} className="animate-spin" /> Transcribing audio…</span>}
          {loadingState === "youtube" && <span className="flex items-center gap-2"><Loader2 size={13} className="animate-spin" /> Fetching YouTube transcript…</span>}
          {loadingState === "video" && <span className="flex items-center gap-2"><Loader2 size={13} className="animate-spin" /> Extracting audio from video…</span>}
          {loadingState === "idle" && sourceText.trim() && <span className="hidden sm:inline">Press Ctrl + Enter to translate</span>}
        </div>
        <button
          onClick={handleTranslate}
          disabled={isBusy || !sourceText.trim()}
          className="h-12 w-full rounded-full bg-primary-600 px-10 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          {loadingState === "translating" ? <><Loader2 size={16} className="mr-2 inline animate-spin" />Translating…</> : "Translate"}
        </button>
      </div>
    </section>
  );
}

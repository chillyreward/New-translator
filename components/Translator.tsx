"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeftRight, Bookmark, BookmarkCheck, Check, Copy, Loader2, Mic, Share2, Square, Volume2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

type Dir = "en" | "sw" | "gk";
type Source = "local" | "gemma" | "gpt-4o" | null;
type Speak = "idle" | "loading" | "playing";

const TRY = ["How are you?", "Thank you very much", "Good morning", "Where is the market?", "I am learning Kikuyu"];
const RECENT_KEY = "gikuyu:recent:v1";
type Recent = { src: string; out: string; dir: Dir };

const LABEL: Record<Dir, string> = { en: "English", sw: "Kiswahili", gk: "Gĩkũyũ" };
const LANG_ATTR: Record<Dir, string> = { en: "en", sw: "sw", gk: "ki" };

const iconBtn =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-highland/10 hover:text-highland disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white";

export function Translator({ initialText = "" }: { initialText?: string }) {
  const { addSavedPhrase } = useStore();
  const [dir, setDir] = useState<Dir>("en");
  const [lastSrc, setLastSrc] = useState<"en" | "sw">("en");
  const [text, setText] = useState(initialText);
  const [out, setOut] = useState("");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<Source>(null);
  const [wav, setWav] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [speak, setSpeak] = useState<Speak>("idle");
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [recent, setRecent] = useState<Recent[]>([]);
  const [canShare, setCanShare] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const lastGood = useRef<{ text: string; dir: Dir } | null>(null);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      if (raw) setRecent(JSON.parse(raw));
    } catch {}
  }, []);

  const pushRecent = useCallback((r: Recent) => {
    setRecent((prev) => {
      const next = [r, ...prev.filter((x) => !(x.src === r.src && x.dir === r.dir))].slice(0, 6);
      try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const translate = useCallback(
    async (value: string, d: Dir) => {
      abortRef.current?.abort();
      const trimmed = value.trim();
      if (!trimmed) {
        setOut(""); setSource(null); setWav(null); setError(null); setWorking(false);
        return;
      }
      const ctl = new AbortController();
      abortRef.current = ctl;
      setWorking(true);
      setError(null);
      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: trimmed,
            sourceLang: d === "sw" ? "sw" : "en",
            mode: "translate",
            direction: d === "gk" ? "gk-en" : undefined,
          }),
          signal: ctl.signal,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(res.status >= 500 ? "Translation is not available right now. Please try again in a moment." : data.error || "Translation failed.");
        setOut(data.translation ?? "");
        setSource((data.source as Source) ?? null);
        setWav(d === "gk" ? null : data.wav ?? null);
        setSaved(false);
        lastGood.current = { text: trimmed, dir: d };
        pushRecent({ src: trimmed, out: data.translation ?? "", dir: d });
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
        setError(e instanceof Error ? e.message : "Translation failed.");
      } finally {
        if (abortRef.current === ctl) setWorking(false);
      }
    },
    [pushRecent]
  );

  // Translate as you type: wait for a short pause, then go.
  useEffect(() => {
    const t = setTimeout(() => translate(text, dir), text.trim() ? 600 : 0);
    return () => clearTimeout(t);
  }, [text, dir, translate]);

  const stopAudio = useCallback(() => {
    audioRef.current?.pause();
    audioRef.current = null;
    setSpeak("idle");
  }, []);

  useEffect(() => () => { abortRef.current?.abort(); audioRef.current?.pause(); }, []);

  const listen = async () => {
    if (!out) return;
    if (speak !== "idle") { stopAudio(); return; }
    setError(null);
    try {
      let url = wav;
      if (!url) {
        setSpeak("loading");
        const res = await fetch("/api/speak", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: out, speed: 1 }),
        });
        if (!res.ok) {
          const d = await res.json().catch(() => ({}));
          throw new Error(d.error || "Audio is not available right now.");
        }
        url = URL.createObjectURL(await res.blob());
      }
      const a = new Audio(url);
      audioRef.current = a;
      a.onended = () => setSpeak("idle");
      a.onerror = () => { setSpeak("idle"); setError("Audio could not be played."); };
      setSpeak("playing");
      await a.play();
    } catch (e) {
      setSpeak("idle");
      setError(e instanceof Error ? e.message : "Audio is not available right now.");
    }
  };

  const copy = async () => {
    if (!out) return;
    try { await navigator.clipboard.writeText(out); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { setError("Copy is blocked by this browser."); }
  };

  const save = () => {
    if (!out || saved) return;
    addSavedPhrase({ sourceText: text.trim(), translatedText: out, sourceLang: LABEL[dir], targetLang: dir === "gk" ? "English" : "Gikuyu" });
    setSaved(true);
  };

  const share = () => { if (out) navigator.share?.({ text: out }).catch(() => {}); };

  const swap = () => {
    stopAudio();
    if (dir === "gk") {
      setDir(lastSrc);
    } else {
      setLastSrc(dir);
      setDir("gk");
    }
    setText(out);
    setOut("");
  };

  const pickSource = (d: "en" | "sw") => { setLastSrc(d); setDir(d); };

  const mic = async () => {
    if (recording) { recRef.current?.stop(); return; }
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      recRef.current = mr;
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size) chunksRef.current.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        setTranscribing(true);
        try {
          const fd = new FormData();
          fd.append("audio", new Blob(chunksRef.current, { type: "audio/webm" }), "recording.webm");
          const res = await fetch("/api/transcribe", { method: "POST", body: fd });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Could not transcribe that.");
          setText(data.transcript ?? data.text ?? "");
        } catch (e) {
          setError(e instanceof Error ? e.message : "Could not transcribe that.");
        } finally {
          setTranscribing(false);
        }
      };
      mr.start();
      setRecording(true);
    } catch {
      setError("Microphone access was denied.");
    }
  };

  const target: Dir = dir === "gk" ? "en" : "gk";

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      <div className="grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr]">
        {/* Source */}
        <section
          aria-label="Text to translate"
          className="flex flex-col rounded-2xl border border-highland/15 bg-white shadow-[0_1px_0_rgba(14,59,44,.06)] focus-within:border-tea focus-within:ring-2 focus-within:ring-tea/30 dark:border-white/10 dark:bg-slate-900"
        >
          <div className="flex min-h-14 items-center gap-1 border-b border-highland/10 px-3 dark:border-white/10">
            {dir === "gk" ? (
              <span className="px-3 text-sm font-semibold text-highland dark:text-slate-100">Gĩkũyũ</span>
            ) : (
              <div role="radiogroup" aria-label="Translate from" className="flex gap-1">
                {(["en", "sw"] as const).map((d) => (
                  <button
                    key={d}
                    role="radio"
                    aria-checked={dir === d}
                    onClick={() => pickSource(d)}
                    className={cn(
                      "h-11 rounded-full px-4 text-sm font-semibold transition-colors",
                      dir === d ? "bg-highland text-white dark:bg-tea" : "text-slate-600 hover:bg-highland/10 dark:text-slate-300 dark:hover:bg-white/10"
                    )}
                  >
                    {LABEL[d]}
                  </button>
                ))}
              </div>
            )}
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) translate(text, dir); }}
            lang={LANG_ATTR[dir]}
            spellCheck={dir !== "gk"}
            maxLength={5000}
            placeholder={dir === "gk" ? "Andika kana ũhĩnge hha…" : "Type or paste here"}
            aria-label={`Text in ${LABEL[dir]}`}
            className="min-h-[200px] w-full flex-1 resize-none bg-transparent p-5 text-2xl leading-snug text-ink placeholder:text-slate-400 focus:outline-none md:min-h-[300px] md:text-[1.75rem] dark:text-slate-50"
            style={{ outline: "none" }}
          />
          <div className="flex min-h-14 items-center gap-1 px-3 pb-2">
            <button onClick={mic} disabled={transcribing} className={cn(iconBtn, recording && "bg-murram/15 text-murram")} aria-label={recording ? "Stop recording" : "Speak instead of typing"} aria-pressed={recording}>
              {transcribing ? <Loader2 size={20} className="animate-spin" /> : recording ? <Square size={18} fill="currentColor" /> : <Mic size={20} />}
            </button>
            {text && (
              <button onClick={() => { setText(""); stopAudio(); }} className={iconBtn} aria-label="Clear text"><X size={20} /></button>
            )}
            <span className="ml-auto pr-2 text-xs tabular-nums text-slate-500 dark:text-slate-400" aria-hidden="true">{text.length > 0 ? `${text.length} / 5000` : ""}</span>
          </div>
        </section>

        {/* Swap */}
        <div className="flex items-center justify-center">
          <button
            onClick={swap}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-highland/20 bg-white text-highland shadow-sm transition-colors hover:bg-highland hover:text-white dark:border-white/15 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-tea"
            aria-label={`Swap direction. Now ${LABEL[dir]} to ${LABEL[target]}`}
          >
            <ArrowLeftRight size={20} className="rotate-90 md:rotate-0" />
          </button>
        </div>

        {/* Output */}
        <section
          aria-label="Translation"
          className="relative flex flex-col overflow-hidden rounded-2xl border border-highland/15 bg-highland text-chalk shadow-[0_1px_0_rgba(14,59,44,.06)] dark:border-white/10 dark:bg-[#0b2d22]"
        >
          <div className="flex min-h-14 items-center border-b border-white/10 px-5">
            <span className="text-sm font-semibold text-white/90">{LABEL[target]}</span>
          </div>
          {working && <div className="translator-bar absolute left-0 top-14 h-0.5 w-1/3 bg-[#e8683f]" aria-hidden="true" />}
          <div aria-live="polite" lang={LANG_ATTR[target]} className="min-h-[200px] flex-1 p-5 md:min-h-[300px]">
            {out ? (
              <p className={cn("text-2xl leading-snug text-white md:text-[1.9rem]", target === "gk" && "font-serif")}>{out}</p>
            ) : (
              <p className="text-xl leading-snug text-white/60 md:text-2xl">
                {text.trim() ? (working ? "Translating…" : "") : "The translation appears here while you type."}
              </p>
            )}
          </div>
          <div className="px-5 pb-1 text-xs leading-relaxed text-white/75">
            {source === "local" && out && "From the phrase library, with a recorded voice."}
            {source && source !== "local" && out && "Machine translation. Check anything important with a native speaker."}
          </div>
          <div className="flex min-h-14 flex-wrap items-center gap-1 px-3 pb-2">
            <button
              onClick={listen}
              disabled={!out || dir === "gk"}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-murram px-5 text-sm font-semibold text-white transition-colors hover:bg-murram-dark disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/50"
              aria-label={speak === "idle" ? "Listen to the translation" : "Stop audio"}
            >
              {speak === "loading" ? <Loader2 size={18} className="animate-spin" /> : speak === "playing" ? <Square size={16} fill="currentColor" /> : <Volume2 size={18} />}
              {speak === "playing" ? "Stop" : "Listen"}
            </button>
            <button onClick={copy} disabled={!out} className={cn(iconBtn, "text-white/85 hover:bg-white/10 hover:text-white")} aria-label={copied ? "Copied" : "Copy translation"}>
              {copied ? <Check size={20} /> : <Copy size={20} />}
            </button>
            <button onClick={save} disabled={!out} className={cn(iconBtn, "text-white/85 hover:bg-white/10 hover:text-white")} aria-label={saved ? "Saved to your phrases" : "Save phrase"}>
              {saved ? <BookmarkCheck size={20} /> : <Bookmark size={20} />}
            </button>
            {canShare && (
              <button onClick={share} disabled={!out} className={cn(iconBtn, "text-white/85 hover:bg-white/10 hover:text-white")} aria-label="Share translation"><Share2 size={20} /></button>
            )}
          </div>
        </section>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-murram/30 bg-murram/10 px-4 py-3 text-sm text-murram-dark dark:text-[#ffb59f]">{error}</p>
      )}

      {/* Try + recent */}
      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="mb-3 text-sm font-semibold text-slate-600 dark:text-slate-300">Try one</h2>
          <div className="flex flex-wrap gap-2">
            {TRY.map((t) => (
              <button
                key={t}
                onClick={() => { if (dir === "gk") { setDir(lastSrc); } setText(t); }}
                className="min-h-11 rounded-full border border-highland/20 bg-white px-4 text-sm font-medium text-highland transition-colors hover:border-tea hover:bg-tea hover:text-white dark:border-white/15 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-tea"
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        {recent.length > 0 && (
          <div>
            <h2 className="mb-3 text-sm font-semibold text-slate-600 dark:text-slate-300">Recent</h2>
            <ul className="divide-y divide-highland/10 overflow-hidden rounded-2xl border border-highland/15 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-slate-900">
              {recent.map((r) => (
                <li key={`${r.dir}:${r.src}`}>
                  <button
                    onClick={() => { setDir(r.dir); if (r.dir !== "gk") setLastSrc(r.dir); setText(r.src); }}
                    className="flex min-h-12 w-full items-baseline gap-3 px-4 py-2 text-left transition-colors hover:bg-mist dark:hover:bg-white/5"
                  >
                    <span className="min-w-0 flex-1 truncate text-sm text-slate-700 dark:text-slate-200">{r.src}</span>
                    <span lang={r.dir === "gk" ? "en" : "ki"} className={cn("min-w-0 flex-1 truncate text-sm font-medium text-highland dark:text-slate-50", r.dir !== "gk" && "font-serif")}>{r.out}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

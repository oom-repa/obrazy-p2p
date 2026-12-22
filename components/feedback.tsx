"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { submitFeedback, type FeedbackInput } from "@/app/feedback-actions";
import { FEEDBACK_KINDS, PANEL_KINDS, QUESTIONS, REF_COOKIE, cleanRef, type QuestionKey, type SubjectType } from "@/lib/feedback";

// Zpětná vazba v prohlížeči: plovoucí tlačítko na každé stránce a otázka ve správnou chvíli.
// Samo se přiloží jen technické údaje (stránka, prohlížeč, okno, poslední chyba z konzole), nikdy obsah z appky.

let lastError = "";
const noSubscribe = () => () => {};

// Rozhodnutí „ukázat otázku“ pro konkrétní místo (otázka + žádost/obraz/hledání) v rámci načtení stránky.
const shownHere = new Map<string, boolean>();
function shouldShowQuestion(question: string, place: string) {
  const id = `${question}|${place}`;
  if (!shownHere.has(id)) {
    const key = `otazka:${question}`;
    const show = !sessionStorage.getItem(key);
    if (show) sessionStorage.setItem(key, "1");
    shownHere.set(id, show);
  }
  return shownHere.get(id)!;
}

/** Zachytává poslední chybu z konzole a ukládá ?od=jmeno do cookie. Volá se jednou v layoutu (FeedbackButton). */
function useFeedbackContext() {
  useEffect(() => {
    const remember = (value: unknown) => {
      lastError = (value instanceof Error ? `${value.message}\n${value.stack ?? ""}` : String(value)).slice(0, 2000);
    };
    const onError = (e: ErrorEvent) => remember(e.error ?? e.message);
    const onRejection = (e: PromiseRejectionEvent) => remember(e.reason);
    const originalError = console.error;
    console.error = (...args: unknown[]) => {
      remember(args.map((a) => (a instanceof Error ? a.message : String(a))).join(" "));
      originalError(...args);
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);

    const ref = cleanRef(new URLSearchParams(window.location.search).get(REF_COOKIE));
    if (ref) document.cookie = `${REF_COOKIE}=${encodeURIComponent(ref)}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;

    return () => {
      console.error = originalError;
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
}

function context(): Pick<FeedbackInput, "pageUrl" | "userAgent" | "viewport" | "lastError"> {
  return {
    pageUrl: window.location.href,
    userAgent: navigator.userAgent,
    viewport: `${window.innerWidth}×${window.innerHeight}`,
    lastError,
  };
}

/** Tlačítko „Zpětná vazba“ vpravo dole: typ, text (s diktováním), nepovinně „Kdo jste“. */
export function FeedbackButton() {
  useFeedbackContext();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<(typeof PANEL_KINDS)[number]>("bug");
  const [message, setMessage] = useState("");
  const [who, setWho] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function send() {
    startTransition(async () => {
      const result = await submitFeedback({ kind, message, who, ...context() });
      setError(result.ok ? "" : result.error);
      if (!result.ok) return;
      setSent(true);
      setMessage("");
    });
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-2">
      {open && (
        <div className="w-80 max-w-[calc(100vw-2rem)] space-y-3 rounded-lg border border-stone-200 bg-white p-4 text-sm shadow-lg">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif text-lg">Zpětná vazba</h2>
            <button onClick={() => setOpen(false)} aria-label="Zavřít" className="text-stone-400 hover:text-stone-900">
              ✕
            </button>
          </div>
          {sent ? (
            <div className="space-y-3">
              <p>Děkujeme, máme to.</p>
              <button onClick={() => setSent(false)} className="btn">
                Napsat další
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              className="space-y-3"
            >
              <div className="flex gap-1">
                {PANEL_KINDS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKind(k)}
                    className={`rounded-full border px-3 py-1 ${kind === k ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300"}`}
                  >
                    {FEEDBACK_KINDS[k]}
                  </button>
                ))}
              </div>
              <TextWithDictation
                value={message}
                onChange={setMessage}
                required
                placeholder={kind === "bug" ? "Co nefunguje?" : kind === "idea" ? "Co vám chybí?" : "Jak na vás appka působí?"}
              />
              <label className="label">
                Kdo jste (nepovinné)
                <input value={who} onChange={(e) => setWho(e.target.value)} placeholder="jméno nebo e-mail" className="input" />
              </label>
              {error && <p className="text-red-700">{error}</p>}
              <button disabled={pending || !message.trim()} className="btn-primary w-full">
                {pending ? "Odesílám…" : "Odeslat"}
              </button>
              <p className="muted text-xs">Přiložíme adresu stránky a technické údaje o prohlížeči.</p>
            </form>
          )}
        </div>
      )}
      <button onClick={() => setOpen(!open)} className="btn-primary shadow-lg">
        Zpětná vazba
      </button>
    </div>
  );
}

/**
 * Jedna otázka ve správnou chvíli: palec nahoru / dolů (u otázek, které ho mají) a nepovinná věta.
 * Každá otázka se ukáže nejvýš jednou za návštěvu (sessionStorage) a jde zavřít.
 */
export function FeedbackQuestion({
  question,
  subjectType,
  subjectId,
}: {
  question: QuestionKey;
  subjectType?: SubjectType;
  subjectId?: string;
}) {
  const router = useRouter();
  const q = QUESTIONS[question];
  const show = useSyncExternalStore(
    noSubscribe,
    () => shouldShowQuestion(question, subjectId ?? window.location.search),
    () => false,
  );
  const [closed, setClosed] = useState(false);
  const [thumbsUp, setThumbsUp] = useState<boolean | null>(null);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  if (!show || closed) return null;

  function send() {
    startTransition(async () => {
      const result = await submitFeedback({ kind: "question", question, thumbsUp, subjectType, subjectId, message, ...context() });
      setError(result.ok ? "" : result.error);
      if (!result.ok) return;
      setSent(true);
      router.refresh(); // stránka pak ukáže uloženou odpověď
    });
  }

  return (
    <div className="card relative my-6 space-y-3 border-stone-300 bg-stone-50">
      <button onClick={() => setClosed(true)} aria-label="Zavřít" className="absolute top-2 right-3 text-stone-400 hover:text-stone-900">
        ✕
      </button>
      {sent ? (
        <p>Děkujeme za odpověď.</p>
      ) : (
        <>
          <p className="pr-6 font-serif text-lg">{q.text}</p>
          {q.thumbs && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-stone-600">{q.thumbsLabel}:</span>
              <ThumbButton active={thumbsUp === true} onClick={() => setThumbsUp(true)} label="Ano">
                👍
              </ThumbButton>
              <ThumbButton active={thumbsUp === false} onClick={() => setThumbsUp(false)} label="Ne">
                👎
              </ThumbButton>
            </div>
          )}
          <TextWithDictation
            value={message}
            onChange={setMessage}
            placeholder={q.thumbs ? "Jedna věta (nepovinné)" : "Např. velký abstraktní obraz do obýváku…"}
          />
          {error && <p className="text-sm text-red-700">{error}</p>}
          <button onClick={send} disabled={pending || (thumbsUp === null && !message.trim())} className="btn-primary">
            {pending ? "Odesílám…" : "Odeslat"}
          </button>
        </>
      )}
    </div>
  );
}

function ThumbButton({ active, onClick, label, children }: { active: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className={`rounded-full border px-3 py-1 text-lg ${active ? "border-stone-900 bg-white" : "border-stone-300 opacity-70"}`}
    >
      {children}
    </button>
  );
}

type Recognition = {
  lang: string;
  interimResults: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
};

function speechRecognition() {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

/** Textové pole s tlačítkem pro diktování (Web Speech API, kde ho prohlížeč umí). */
function TextWithDictation({
  value,
  onChange,
  placeholder,
  required,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  required?: boolean;
}) {
  const supported = useSyncExternalStore(noSubscribe, () => Boolean(speechRecognition()), () => false);
  const [listening, setListening] = useState(false);
  const recognition = useRef<Recognition | null>(null);
  const valueRef = useRef(value);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  function toggle() {
    if (listening) return recognition.current?.stop();
    const Ctor = speechRecognition();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "cs-CZ";
    r.interimResults = false;
    r.onresult = (e) => {
      const text = Array.from(e.results, (res) => res[0].transcript).join(" ");
      onChange([valueRef.current, text].filter(Boolean).join(" "));
    };
    r.onend = () => setListening(false);
    recognition.current = r;
    r.start();
    setListening(true);
  }

  return (
    <div className="relative">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        required={required}
        placeholder={placeholder}
        className="input pr-10"
      />
      {supported && (
        <button
          type="button"
          onClick={toggle}
          aria-label={listening ? "Zastavit diktování" : "Diktovat"}
          title={listening ? "Zastavit diktování" : "Diktovat"}
          className={`absolute top-2 right-2 rounded-full px-1.5 ${listening ? "animate-pulse bg-red-100" : "hover:bg-stone-100"}`}
        >
          🎤
        </button>
      )}
    </div>
  );
}

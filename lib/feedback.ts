// Zpětná vazba: číselníky, otázky ve správnou chvíli a podoba issue v soukromém repu.
// Čistá logika (bez DB a sítě), ať jde testovat. Zápis a odeslání: app/feedback-actions.ts.

export const APP_NAME = "obrazy-p2p"; // štítek issue v repu se zpětnou vazbou
export const DEFAULT_FEEDBACK_REPO = "oom-repa/zpetna-vazba";
export const REF_COOKIE = "od"; // odkaz pro konkrétního člověka: ?od=jmeno

export const FEEDBACK_KINDS = { bug: "Chyba", idea: "Nápad", impression: "Dojem", question: "Odpověď na otázku" } as const;
export type FeedbackKind = keyof typeof FEEDBACK_KINDS;
/** Typy, které si uživatel vybírá v panelu „Zpětná vazba“. */
export const PANEL_KINDS = ["bug", "idea", "impression"] as const satisfies readonly FeedbackKind[];

export type SubjectType = "request" | "artwork";

/** Otázky ve správnou chvíli. `thumbs` = ptáme se i palcem nahoru / dolů. */
export const QUESTIONS = {
  safety_request: {
    text: "Co by vás uklidnilo ohledně poškození (kauce, pojištění, protokol)?",
    thumbsLabel: "Půjčit si obraz od cizího člověka mi připadá v pohodě",
    thumbs: true,
  },
  safety_artwork: {
    text: "Co by vás uklidnilo ohledně poškození (kauce, pojištění, protokol)?",
    thumbsLabel: "Půjčit svůj obraz cizímu člověku mi připadá v pohodě",
    thumbs: true,
  },
  empty_catalog: { text: "Jaký obraz hledáte?", thumbsLabel: "", thumbs: false },
} as const;
export type QuestionKey = keyof typeof QUESTIONS;

export function isQuestionKey(value: unknown): value is QuestionKey {
  return typeof value === "string" && Object.hasOwn(QUESTIONS, value);
}

export function isFeedbackKind(value: unknown): value is FeedbackKind {
  return typeof value === "string" && Object.hasOwn(FEEDBACK_KINDS, value);
}

/** Jméno z ?od= – jen krátký text bez divných znaků (jde do cookie a do issue). */
export function cleanRef(value: string | null | undefined) {
  return (value ?? "").replace(/[^\p{L}\p{N} ._-]/gu, "").trim().slice(0, 60);
}

export type FeedbackRecord = {
  kind: FeedbackKind;
  question: QuestionKey | null;
  thumbsUp: boolean | null;
  subjectType: SubjectType | null;
  subjectId: string | null;
  message: string;
  who: string;
  ref: string;
  pageUrl: string;
  appVersion: string;
  userEmail: string;
  userRole: string;
  userAgent: string;
  viewport: string;
  lastError: string;
};

const thumbsText = (v: boolean | null) => (v === null ? "" : v ? "👍" : "👎");

/** Titulek a tělo issue v repu se zpětnou vazbou. */
export function buildIssue(f: FeedbackRecord) {
  const label = FEEDBACK_KINDS[f.kind];
  const summary = (f.question ? `${thumbsText(f.thumbsUp)} ${f.message || QUESTIONS[f.question].text}` : f.message)
    .replace(/\s+/g, " ")
    .trim();
  const title = `[${APP_NAME}] ${label}: ${summary.length > 70 ? `${summary.slice(0, 69)}…` : summary || "(bez textu)"}`;

  const rows: [string, string][] = [
    ["Typ", label],
    ["Otázka", f.question ? QUESTIONS[f.question].text : ""],
    ["Palec", thumbsText(f.thumbsUp)],
    ["Týká se", f.subjectType && f.subjectId ? `${f.subjectType === "request" ? "žádost" : "obraz"} ${f.subjectId}` : ""],
    ["Kdo", f.who],
    ["Odkaz ?od=", f.ref],
    ["Stránka", f.pageUrl],
    ["Verze", f.appVersion],
    ["Účet", f.userEmail ? `${f.userEmail} (${f.userRole})` : f.userRole],
    ["Prohlížeč", f.userAgent],
    ["Okno", f.viewport],
  ];
  const table = rows
    .filter(([, value]) => value)
    .map(([key, value]) => `| ${key} | ${value.replace(/\|/g, "\\|").replace(/\n/g, " ")} |`)
    .join("\n");
  const body = [
    f.message ? f.message : "_(bez textu)_",
    "",
    "| | |",
    "|---|---|",
    table,
    f.lastError ? `\n**Poslední chyba v konzoli**\n\n\`\`\`\n${f.lastError}\n\`\`\`` : "",
  ].join("\n");
  return { title, body, labels: [APP_NAME] };
}

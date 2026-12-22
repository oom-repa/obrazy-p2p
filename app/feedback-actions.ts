"use server";

import { eq } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEMO_EMAIL } from "@/lib/demo-account";
import {
  DEFAULT_FEEDBACK_REPO,
  REF_COOKIE,
  buildIssue,
  cleanRef,
  isFeedbackKind,
  isQuestionKey,
  type FeedbackRecord,
} from "@/lib/feedback";
import { feedback } from "@/lib/schema";
import { GITHUB_TIMEOUT_MS, takeFeedbackSlot } from "@/lib/feedback-limit";

// Zpětná vazba jde i od nepřihlášených. Uloží se do tabulky feedback a s env FEEDBACK_GITHUB_TOKEN
// (smí jen zakládat issues v repu se zpětnou vazbou) se založí issue. Token zůstává na serveru.

export type FeedbackInput = {
  kind: string;
  question?: string;
  thumbsUp?: boolean | null;
  subjectType?: "request" | "artwork";
  subjectId?: string;
  message: string;
  who?: string;
  pageUrl: string;
  userAgent: string;
  viewport: string;
  lastError?: string;
};

const cut = (value: string | undefined, max: number) => (value ?? "").trim().slice(0, max);
const isUuid = (id: string | undefined) => !!id && /^[0-9a-f-]{36}$/.test(id);

export async function submitFeedback(input: FeedbackInput) {
  const user = await currentUser();
  const question = isQuestionKey(input.question) ? input.question : null;
  const kind = question ? "question" : isFeedbackKind(input.kind) ? input.kind : "impression";
  const message = cut(input.message, 5000);
  if (!message && input.thumbsUp == null) return { ok: false as const, error: "Napište prosím pár slov." };
  const limited = await takeFeedbackSlot(db(), await headers(), user?.id);
  if (limited) return { ok: false as const, error: limited };

  const record: FeedbackRecord = {
    kind,
    question,
    thumbsUp: question && typeof input.thumbsUp === "boolean" ? input.thumbsUp : null,
    subjectType: question && isUuid(input.subjectId) && input.subjectType ? input.subjectType : null,
    subjectId: question && isUuid(input.subjectId) && input.subjectType ? input.subjectId! : null,
    message,
    who: cut(input.who, 200),
    ref: cleanRef((await cookies()).get(REF_COOKIE)?.value),
    pageUrl: cut(input.pageUrl, 1000),
    appVersion: (process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 12) || "lokálně",
    userEmail: user?.email ?? "",
    userRole: !user ? "nepřihlášený" : user.email === DEMO_EMAIL ? "demo účet" : "uživatel",
    userAgent: cut(input.userAgent, 500),
    viewport: cut(input.viewport, 50),
    lastError: cut(input.lastError, 2000),
  };

  const [row] = await db()
    .insert(feedback)
    .values({ ...record, userId: user?.id ?? null })
    .returning({ id: feedback.id });

  const issueUrl = await createIssue(record);
  if (issueUrl) await db().update(feedback).set({ githubIssueUrl: issueUrl }).where(eq(feedback.id, row.id));
  return { ok: true as const };
}

/** Issue v soukromém repu; bez tokenu nebo při chybě jen zůstane záznam v DB. */
async function createIssue(record: FeedbackRecord) {
  const token = process.env.FEEDBACK_GITHUB_TOKEN;
  if (!token) return null;
  const repo = process.env.FEEDBACK_GITHUB_REPO || DEFAULT_FEEDBACK_REPO;
  const issue = buildIssue(record);
  const post = (body: object) =>
    fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "obrazy-p2p-feedback",
      },
      body: JSON.stringify(body),
    });
  try {
    let res = await post(issue);
    // Štítek může chybět a token ho nesmí založit – pak issue aspoň bez štítku.
    if (res.status === 422) res = await post({ title: issue.title, body: issue.body });
    if (!res.ok) {
      console.warn(`feedback: GitHub issue se nepovedlo založit (${res.status})`);
      return null;
    }
    return ((await res.json()) as { html_url?: string }).html_url ?? null;
  } catch (e) {
    console.warn("feedback: GitHub issue se nepovedlo založit", e);
    return null;
  }
}

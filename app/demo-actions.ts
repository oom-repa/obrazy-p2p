"use server";

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/access";
import { pool } from "@/lib/db";
import { resetDemoData } from "@/lib/demo-reset.mjs";

/** Odkud se tlačítko mačká (a kam se vracíme); jiné cesty nepřijímáme. */
const RETURN_PATHS = ["/administrace", "/o-demu"];

/**
 * „Přegenerovat demo data“ (tlačítko v administraci a na stránce O tomto demu, potvrzuje se dialogem):
 * smaže data appky a nahraje výchozí sadu ze seed.sql včetně demo účtů všech rolí (lib/demo-reset.mjs).
 * Smí každý přihlášený – demo účty jsou sdílené a demo má jít kdykoli vrátit do výchozího stavu.
 */
export async function regenerateDemoData(form: FormData) {
  await requireProfile();
  const from = String(form.get("from") ?? "");
  const back = RETURN_PATHS.includes(from) ? from : "/o-demu";
  // seed.sql je u serverových funkcí díky outputFileTracingIncludes v next.config.ts.
  const seedSql = await readFile(join(process.cwd(), "seed.sql"), "utf8");
  const client = await pool().connect();
  let failed = false;
  try {
    await resetDemoData(client, { password: process.env.DEMO_PASSWORD, seedSql });
  } catch (error) {
    console.error("přegenerování demo dat:", error);
    failed = true;
  } finally {
    client.release();
  }
  revalidatePath("/", "layout");
  redirect(`${back}?demo=${failed ? "chyba" : "pregenerovano"}`);
}

// Demo účty + ukázková data, automaticky po migracích (vercel-build, Docker start). Idempotentní:
// 1) založí chybějící demo účty a fiktivní sousedy (Jan, Eva) v neon_auth (lib/demo-provision.mjs), heslo z env DEMO_PASSWORD,
// 2) nahraje seed.sql (oba bloky se přeskočí, když data už jsou),
// 3) nahraje fotky ze seed/photos do Object Storage (přepsání stejných souborů nevadí).
// Na Vercelu jen při produkčním buildu (jako migrace), preview deploye databázi nemění.
// Chyba tu build nezastaví: demo účet se pojistně založí i při prvním přihlášení.
import { readFile, readdir } from "node:fs/promises";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import pg from "pg";
import { ensureDemoAccounts } from "../lib/demo-provision.mjs";

if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
  console.log(`demo-setup: přeskočeno (VERCEL_ENV=${process.env.VERCEL_ENV})`);
  process.exit(0);
}
if (!process.env.DATABASE_URL) {
  console.log("demo-setup: přeskočeno (chybí DATABASE_URL)");
  process.exit(0);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL.replace("-pooler.", ".") });
try {
  await client.connect();
  if (process.env.DEMO_PASSWORD) {
    const created = await ensureDemoAccounts(client, process.env.DEMO_PASSWORD);
    console.log(`demo-setup: demo účty v pořádku${created.length ? `, nově založeno ${created.length}` : ""}`);
  } else {
    console.warn("demo-setup: chybí DEMO_PASSWORD, demo účty nezakládám");
  }
  await client.query(await readFile(new URL("../seed.sql", import.meta.url), "utf8"));
  console.log("demo-setup: ukázková data hotová");
} catch (error) {
  console.error("demo-setup: selhalo –", error instanceof Error ? error.message : error);
} finally {
  await client.end().catch(() => {});
}

if (process.env.STORAGE_ENDPOINT && process.env.STORAGE_ACCESS_KEY_ID) {
  try {
    const s3 = new S3Client({
      endpoint: process.env.STORAGE_ENDPOINT,
      region: process.env.STORAGE_REGION || "eu-central-1",
      credentials: { accessKeyId: process.env.STORAGE_ACCESS_KEY_ID, secretAccessKey: process.env.STORAGE_SECRET_ACCESS_KEY },
      forcePathStyle: true,
    });
    const dir = new URL("../seed/photos/", import.meta.url);
    for (const name of await readdir(dir)) {
      await s3.send(
        new PutObjectCommand({
          Bucket: process.env.STORAGE_BUCKET || "obrazy",
          Key: `seed/${name}`,
          Body: await readFile(new URL(name, dir)),
          ContentType: "image/jpeg",
        }),
      );
    }
    console.log("demo-setup: fotky ze seedu nahrané");
  } catch (error) {
    console.error("demo-setup: nahrání fotek selhalo –", error instanceof Error ? error.message : error);
  }
} else {
  console.log("demo-setup: fotky přeskočeny (chybí STORAGE_*)");
}

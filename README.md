# Obrazy na půl roku

P2P půjčování a výměna obrazů („Airbnb na obrazy“): vlastníte obraz → nabídnete ho → půjčíte si jiný → za pár měsíců rotace dál. Appka řeší nabídku, žádost a domluvu; předání, kauce i pojištění probíhají offline mezi lidmi. Zadání: [Trello karta](https://trello.com/c/56vZr5Co).

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, Neon Postgres (Frankfurt) + Drizzle (jen query builder), Neon Auth (Managed Better Auth, e-mail + heslo), Neon Object Storage (privátní bucket, presigned URL). Hosting Vercel (`fra1`), `Dockerfile` jako záložní cesta.

## Jak to funguje

1. **Moje obrazy** (`/pridat`, `/moje-obrazy`): 1–5 fotek (zmenšení v prohlížeči, nahrání přímo do Object Storage přes presigned URL), název, autor, rozměry, technika, hodnotové pásmo, město, popis, stav.
2. **Katalog** (`/`): galerie, filtry město (bez diakritiky), styl, šířka a výška od–do, hodnota; půjčené obrazy mají štítek „Právě půjčeno“. Obrazy vidí jen přihlášení.
3. **Žádost** (`/obraz/[id]`): zpráva, doba 1/3/6 měsíců a volitelně vlastní obraz na výměnu. Vlastník v `/zapujcky` přijme nebo odmítne.
4. **Zápůjčka** (`/zapujcka/[id]`): po přijetí obě strany vidí kontakty; stavy domluveno → předáno → vráceno. U výměny jsou půjčené oba obrazy, po vrácení se oba vrátí do katalogu. Blížící se konec (≤ 14 dní) = štítek v přehledu.
5. **Důvěra:** po vrácení palec + komentář; veřejný profil `/uzivatel/[id]` s počtem úspěšných zápůjček.

**Soukromí:** e-mail a telefon se čtou jen v `getLoanForParty` (`lib/queries.ts`) pro dvě strany zápůjčky. Zápisy kontrolují vlastníka nebo strany zápůjčky v `app/actions.ts`; jednu běžící zápůjčku na obraz hlídá i unikátní index.

## Struktura

- `app/` – stránky, server actions (`app/actions.ts`), `app/api/health`
- `lib/` – `artworks.ts` (číselníky, stavy, termíny, filtry; čistá logika), `queries.ts` (čtení), `access.ts` (profil přihlášeného), `storage.ts` (S3), `schema.ts` (zrcadlí migrace)
- `migrations/NNN_*.sql` + `scripts/migrate.mjs` – migrace (na Vercelu při produkčním buildu); nasazenou migraci needitovat, přidat novou
- `seed.sql` + `seed/photos` + `npm run db:seed` – 8 fiktivních obrazů od 3 uživatelů + 1 běžící zápůjčka (fotky jsou vlastní generované obrázky)
- `lib/demo-data.ts` – kdo ještě nemá vlastní obraz, dostane po přihlášení 2 ukázkové obrazy, příchozí a odeslanou žádost
- `tests/` – `node --test`

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole (Postgres, Auth, Storage)
npm install
npm run db:migrate
npm run dev                  # zaregistrujte demo@, jan@ a eva@obrazy-p2p-demo.cz
npm run db:seed
npm test && npm run lint && npm run build
```

Docker: `docker build -t obrazy-p2p . && docker run -p 3000:3000 --env-file .env.local obrazy-p2p`.

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, build command `npm run vercel-build`, Node 22, proměnné z `.env.example` jako *sensitive*. V Neonu přidat produkční adresu do *Auth → trusted domains*. Postup: `PLAYBOOK.md` v `oom-repa/factory`.

Registrace jen pro pozvané: e-maily nebo domény (`@firma.cz`) z env `ALLOWED_EMAILS` (čárkami, typ *plain*; prázdné = nikdo, přihlášení existujících účtů funguje dál). Kontrolu v `app/api/auth` jde obejít přímým voláním Neon Auth, proto ji skutečně vynucuje blokující webhook Neon Auth `user.before_create` na `https://<adresa appky>/api/neon-auth-webhook` (*Settings → Better Auth → Webhooks*).

Demo pro zájemce: přihlášení jménem `demo` a heslem `demo` server přeloží na demo účet `demo@obrazy-p2p-demo.cz` (`lib/demo-account.ts`); jeho heslo je jen v env `DEMO_PASSWORD` (ve Vercelu typ sensitive).

# Obrazy na půl roku

P2P půjčování a výměna obrazů („Airbnb na obrazy“): vlastníte obraz → nabídnete ho → půjčíte si jiný → za pár měsíců rotace dál. Appka řeší nabídku, žádost a domluvu; předání, kauce i pojištění probíhají offline mezi lidmi.

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, Neon Postgres (Frankfurt) + Drizzle (jen query builder), Neon Auth (Managed Better Auth, e-mail + heslo), Neon Object Storage (privátní bucket, presigned URL). Hosting Vercel (`fra1`), `Dockerfile` jako záložní cesta.

## Kontext

Co appka řeší a proč. Tahle sekce je zadání pro vývojáře a coding agenty; zbytek README popisuje, co je hotové a jak to spustit.

### Problém
Dívat se celý rok na stejné obrazy omrzí, ale kupovat nové je drahé. Stačilo by vlastnit jeden a obrazy mezi lidmi půjčovat a po půl roce posílat dál.

### Pro koho
Lidé, kteří mají doma obrazy a chtějí je obměňovat.

### Co má appka dělat
- Moje obrazy: 1–5 fotek, název, autor, rozměry, technika, orientační hodnota v pásmech, město, popis, stav (k zapůjčení, právě půjčeno, skryto).
- Katalog jako galerie (fotky na prvním místě), filtry město, styl, rozměry, hodnota. Katalog vidí jen přihlášení.
- Žádost o zápůjčku je jádro: text, volitelně nabídka vlastního obrazu na výměnu, doba 1, 3 nebo 6 měsíců. Vlastník přijme nebo odmítne.
- Kontakty se odkryjí až po přijetí.
- Zápůjčka ve stavech domluveno, předáno, vráceno; u výměny jsou provázané obě strany; půjčený obraz je v katalogu označený.
- Blížící se konec zápůjčky jen jako štítek v přehledu.
- Důvěra: počet úspěšných zápůjček na profilu, po vrácení hodnocení palcem a komentářem.
- Viditelná věta, že předání, kauci a pojištění si strany domlouvají samy.

### Co záměrně není v rozsahu
- Platby, kauce v systému, pojištění, doprava, chat, aukce a prodej, AI.

### Hotovo, když
1. Nahraju obraz s fotkami a najdu cizí přes filtry.
2. Pošlu žádost s nabídkou výměny, vlastník přijme, oba vidíme kontakty.
3. Zápůjčka projde stavy předáno a vráceno a obraz se vrátí do katalogu.
4. Profil ukazuje počet úspěšných zápůjček a hodnocení.

### Kde je potenciál a co má prototyp ověřit
- Výměna obrazů mezi domácnostmi jako byznys prakticky neexistuje. Fungující modely půjčují vlastní kurátorovaný inventář za předplatné, hlavně firmám (kanceláře, hotely).
- Bolest je slabá a náhrada zdarma (výměna s kamarády). Poplatek za výměnu nikdo nezaplatí.
- Nulový test: skupina na sociální síti „vyměň si obraz“. Když se výměny nechytí ani zdarma, hypotéza neplatí.
- Jediná komerční ozvěna: rotace umění v ubytovacích a kancelářských prostorech, což je jiný byznys.
- Ověřit: svěří lidé obraz cizímu člověku a co by jim dodalo jistotu?

### Rizika a hranice
- Hlavní problém je pojištění a ochrana před poškozením; křehká logistika.
- Spory o hodnotu (originál proti tisku).
- Málo lidí vlastní „směnitelné“ umění. Nápad je hodnocený jako slabší.

### Zásady pro prototyp
- Řeší se hlavní průchod, ne okrajové stavy. Appka má vypadat jako hotový produkt, uvnitř zůstat jednoduchá.
- Nemusí být v produkční kvalitě, ale musí jít snadno hlásit a rychle opravovat chyby.
- Rozhoduje, jestli prototyp ukáže podnikatelský potenciál nápadu.
- Repo je veřejné: žádná tajemství, v seedu jen vymyšlená data.

## Jak to funguje

1. **Moje obrazy** (`/pridat`, `/moje-obrazy`): 1–5 fotek (zmenšení v prohlížeči, nahrání přímo do Object Storage přes presigned URL), název, autor, rozměry, technika, hodnotové pásmo, město, popis, stav.
2. **Katalog** (`/`): galerie, filtry město (bez diakritiky), styl, šířka a výška od–do, hodnota; půjčené obrazy mají štítek „Právě půjčeno“. Obrazy vidí jen přihlášení.
3. **Žádost** (`/obraz/[id]`): zpráva, doba 1/3/6 měsíců a volitelně vlastní obraz na výměnu. Vlastník v `/zapujcky` přijme nebo odmítne.
4. **Zápůjčka** (`/zapujcka/[id]`): po přijetí obě strany vidí kontakty; stavy domluveno → předáno → vráceno. U výměny jsou půjčené oba obrazy, po vrácení se oba vrátí do katalogu. Blížící se konec (≤ 14 dní) = štítek v přehledu.
5. **Důvěra:** po vrácení palec + komentář; veřejný profil `/uzivatel/[id]` s počtem úspěšných zápůjček.
6. **Administrace** (`/administrace`): jen pro provozovatele, přehled uživatelů, obrazů, žádostí a zápůjček (jen čtení).

**Soukromí:** e-mail a telefon se čtou jen v `getLoanForParty` (`lib/queries.ts`) pro dvě strany zápůjčky. Zápisy kontrolují vlastníka nebo strany zápůjčky v `app/actions.ts`; jednu běžící zápůjčku na obraz hlídá i unikátní index.

## Struktura

- `app/` – stránky, server actions (`app/actions.ts`), `app/api/health`
- `lib/` – `artworks.ts` (číselníky, stavy, termíny, filtry; čistá logika), `queries.ts` (čtení), `access.ts` (profil přihlášeného), `storage.ts` (S3), `schema.ts` (zrcadlí migrace)
- `migrations/NNN_*.sql` + `scripts/migrate.mjs` – migrace (na Vercelu při produkčním buildu); nasazenou migraci needitovat, přidat novou
- `seed.sql` + `seed/photos` + `npm run db:seed` – 8 fiktivních obrazů od 3 uživatelů + 1 běžící zápůjčka (fotky jsou vlastní generované obrázky)
- `lib/demo-data.ts` – kdo ještě nemá vlastní obraz, dostane po přihlášení 2 ukázkové obrazy, příchozí a odeslanou žádost (demo účty rolí ne, ty mají data ze `seed.sql`)
- `lib/demo-account.ts` – demo účty rolí a kdo je provozovatel; `lib/admin.ts` – dotazy administrace
- `tests/` – `node --test`

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole (Postgres, Auth, Storage)
npm install
npm run db:migrate
npm run dev                  # zaregistrujte demo@, jan@, eva@, vlastnik@ a zajemce@obrazy-p2p-demo.cz
npm run db:seed
npm test && npm run lint && npm run build
```

Docker: `docker build -t obrazy-p2p . && docker run -p 3000:3000 --env-file .env.local obrazy-p2p`.

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, build command `npm run vercel-build`, Node 22, proměnné z `.env.example` jako *sensitive*. V Neonu přidat produkční adresu do *Auth → trusted domains*. Postup: `PLAYBOOK.md` v `oom-repa/factory`.

Registrace jen pro pozvané: e-maily nebo domény (`@firma.cz`) z env `ALLOWED_EMAILS` (čárkami, typ *plain*; prázdné = nikdo, přihlášení existujících účtů funguje dál). Kontrolu v `app/api/auth` jde obejít přímým voláním Neon Auth, proto ji skutečně vynucuje blokující webhook Neon Auth `user.before_create` na `https://<adresa appky>/api/neon-auth-webhook` (*Settings → Better Auth → Webhooks*).

Demo pro zájemce: každá role má vlastní demo účet, na přihlašovací stránce jsou tlačítka „Vyzkoušet jako …“. Server přeloží jméno a heslo `demo` na demo účet (`lib/demo-account.ts`); heslo všech demo účtů je jen v env `DEMO_PASSWORD` (ve Vercelu typ sensitive).

| Jméno / heslo | Účet | Role a data ze seedu |
| --- | --- | --- |
| `demo-vlastnik` / `demo` | `vlastnik@obrazy-p2p-demo.cz` | vlastník: 4 obrazy, čekající žádosti (od zájemce a od Jana s výměnou) |
| `demo-zajemce` / `demo` | `zajemce@obrazy-p2p-demo.cz` | zájemce: jedna schválená zápůjčka (domluveno, kontakty viditelné) |
| `demo` / `demo` | `demo@obrazy-p2p-demo.cz` | provozovatel: administrace `/administrace` |

Role se odvozuje jen z e-mailu, v appce ji nejde změnit. Další provozovatele jde přidat env `OPERATOR_EMAILS`. Demo účty jsou sdílené: kdo přijme žádost nebo posune zápůjčku, změní data i dalším; obnova = smazat data demo účtů a znovu `npm run db:seed`.

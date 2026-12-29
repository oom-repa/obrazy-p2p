# Obrazy na půl roku

**Běží na:** https://obrazy-p2p.vercel.app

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

## Demo

Stejný text je v appce na stránce **O tomto demu** (`/o-demu`, odkaz v hlavičce a na přihlašovací stránce, funguje i bez přihlášení).

Obrazy na půl roku je půjčovna obrazů mezi sousedy. Kdo má doma obraz, nabídne ho, půjčí si jiný a za pár měsíců obrazy zase vymění. Appka řeší nabídku, žádost a domluvu; předání, kauci a pojištění si lidé domlouvají sami.

**Role** (heslo všech demo účtů `demo`, na přihlašovací stránce stačí „Vyzkoušet jako …“):
- **Vlastník** (`vlastnik.vera`) nabízí své obrazy a přijímá nebo odmítá žádosti.
- **Zájemce** (`zajemce.zbynek`) hledá v katalogu a posílá žádosti, případně nabídne vlastní obraz na výměnu. Ve skutečnosti je každý uživatel vlastníkem i zájemcem zároveň.
- **Provozovatel** (`provozovatel`) má navíc administraci s přehledem celé platformy.

**Co je plně funkční**
- Přihlášení, registrace pozvaných a demo účty pro každou roli.
- Nabídka obrazu s 1–5 fotkami (fotky se opravdu nahrávají a ukládají), úprava, skrytí.
- Katalog s filtry město, styl, rozměry a hodnota; půjčené obrazy mají štítek „Právě půjčeno“.
- Žádost o zápůjčku na 1, 3 nebo 6 měsíců, volitelně s nabídkou vlastního obrazu na výměnu; vlastník ji přijme nebo odmítne.
- Po přijetí obě strany vidí kontakty (e-mail a telefon), dřív ne.
- Zápůjčka ve stavech domluveno → předáno → vráceno, u výměny se posouvají oba obrazy; po vrácení se obraz vrátí do katalogu.
- Štítek „Blíží se konec“ v přehledu zápůjček, hodnocení palcem a komentářem, počet úspěšných zápůjček na profilu.
- Administrace provozovatele (přehled všeho, jen čtení) a tlačítko „Zpětná vazba“ na každé stránce.

**Co je simulované nebo chybí**
- Všechna data jsou vymyšlená: lidé, obrazy, telefony i e-maily. Fotky jsou vygenerované obrázky.
- Sousedé Jan Vymyšlený a Eva Ukázková jsou fiktivní, za ně se přihlásit nejde. Jejich žádosti jsou připravené předem.
- Nikomu se nic neposílá: žádné e-maily ani upozornění, novou žádost uvidíte jen po přihlášení.
- Platby, kauce, pojištění, doprava a chat záměrně nejsou. Předání a vrácení se v appce jen označí tlačítkem, skutečně probíhá mimo appku.
- Konec zápůjčky je jen štítek, appka nic nevymáhá ani nepřipomíná.
- Demo účty jsou sdílené: co v nich změníte, uvidí i další, kdo demo zkouší. Výchozí stav vrátí „Přegenerovat demo data“.

**Ukázka za pět minut**
1. Přihlaste se jako zájemce Zbyněk. V katalogu vyfiltrujte třeba město Brno, otevřete obraz a pošlete žádost na 3 měsíce.
2. Odhlaste se a přihlaste jako vlastnice Věra. V „Zápůjčky“ čekají dvě žádosti: od Zbyňka na „Ranní jezero“ a od Jana na „Tečky a kruhy“ s nabídkou výměny. Přijměte jednu z nich; na stránce zápůjčky jsou teď vidět kontakty obou stran.
3. Na zápůjčce klikněte „Obraz je předaný“ a pak „Obraz je vrácený“. Obraz je zpátky v katalogu a můžete dát hodnocení palcem a komentářem; v profilu přibude úspěšná zápůjčka.
4. Přihlaste se jako provozovatelka Dana a v „Administrace“ ukažte přehled uživatelů, obrazů, žádostí a zápůjček.
5. Po ukázce vraťte demo do výchozího stavu tlačítkem „Přegenerovat demo data“.

## Jak to funguje

1. **Moje obrazy** (`/pridat`, `/moje-obrazy`): 1–5 fotek (zmenšení v prohlížeči, nahrání přímo do Object Storage přes presigned URL), název, autor, rozměry, technika, hodnotové pásmo, město, popis, stav.
2. **Katalog** (`/`): galerie, filtry město (bez diakritiky), styl, šířka a výška od–do, hodnota; půjčené obrazy mají štítek „Právě půjčeno“. Obrazy vidí jen přihlášení.
3. **Žádost** (`/obraz/[id]`): zpráva, doba 1/3/6 měsíců a volitelně vlastní obraz na výměnu. Vlastník v `/zapujcky` přijme nebo odmítne.
4. **Zápůjčka** (`/zapujcka/[id]`): po přijetí obě strany vidí kontakty; stavy domluveno → předáno → vráceno. U výměny jsou půjčené oba obrazy, po vrácení se oba vrátí do katalogu. Blížící se konec (≤ 14 dní) = štítek v přehledu.
5. **Důvěra:** po vrácení palec + komentář; veřejný profil `/uzivatel/[id]` s počtem úspěšných zápůjček.
6. **Administrace** (`/administrace`): jen pro provozovatele, přehled uživatelů, obrazů, žádostí a zápůjček (jen čtení).
7. **Přegenerovat demo data** (tlačítko v administraci a na `/o-demu` pro přihlášené, s potvrzením; `app/demo-actions.ts`, `lib/demo-reset.mjs`): v jedné transakci smaže hodnocení, zápůjčky, žádosti, obrazy a profily, zajistí demo účty všech rolí a znovu spustí `seed.sql`. Data v seedu jsou relativní k dnešku. Nemaže účty v `neon_auth` ani zpětnou vazbu; soubory nahraných fotek zůstanou v Object Storage nepoužité. Z příkazové řádky `npm run db:reset`.

6. **Zpětná vazba** (`components/feedback.tsx`, `app/feedback-actions.ts`, `lib/feedback.ts`): tlačítko „Zpětná vazba“ na každé stránce i pro nepřihlášené (Chyba / Nápad / Dojem, text s diktováním, nepovinně „Kdo jste“). Samo se přiloží adresa stránky, verze (commit), účet a role, prohlížeč, velikost okna a poslední chyba z konzole, nikdy obsah z appky. Otázky ve správnou chvíli (nejvýš jednou za návštěvu, jdou zavřít): po odeslání žádosti a po vložení obrazu „Co by vás uklidnilo ohledně poškození?“ (palec + věta; odpověď pak autor vidí u žádosti v `/zapujcky` a u obrazu), u prázdného výsledku filtru „Jaký obraz hledáte?“. Ukládá se do tabulky `feedback` a s env `FEEDBACK_GITHUB_TOKEN` zároveň jako issue do soukromého repa `FEEDBACK_GITHUB_REPO` (výchozí `oom-repa/zpetna-vazba`) se štítkem `obrazy-p2p`. Odkaz `?od=jmeno` se uloží do cookie a přidá ke všemu, co ten člověk pošle.

**Soukromí:** e-mail a telefon se čtou jen v `getLoanForParty` (`lib/queries.ts`) pro dvě strany zápůjčky. Zápisy kontrolují vlastníka nebo strany zápůjčky v `app/actions.ts`; jednu běžící zápůjčku na obraz hlídá i unikátní index.

## Struktura

- `app/` – stránky, server actions (`app/actions.ts`), `app/api/health`, `app/o-demu` (O tomto demu)
- `lib/` – `artworks.ts` (číselníky, stavy, termíny, filtry; čistá logika), `queries.ts` (čtení), `access.ts` (profil přihlášeného), `storage.ts` (S3), `schema.ts` (zrcadlí migrace)
- `migrations/NNN_*.sql` + `scripts/migrate.mjs` – migrace (na Vercelu při produkčním buildu); nasazenou migraci needitovat, přidat novou
- `scripts/demo-setup.mjs` – po migracích při produkčním buildu (a v Dockeru při startu): založí demo účty, nahraje `seed.sql` a fotky ze `seed/photos`; idempotentní (ručně `npm run db:seed`)
- `seed.sql` + `seed/photos` – 8 fiktivních obrazů od 3 uživatelů + 1 běžící zápůjčka, data demo účtů rolí (fotky jsou vlastní generované obrázky); datumy relativní k dnešku, bez testovacích zbytků (hlídá `tests/demo-reset.test.ts`)
- `lib/demo-reset.mjs` – „Přegenerovat demo data“ (smazání dat appky + `seed.sql`), volá ho `app/demo-actions.ts` i `npm run db:reset`
- `lib/demo-data.ts` – kdo ještě nemá vlastní obraz, dostane po přihlášení 2 ukázkové obrazy, příchozí a odeslanou žádost (demo účty rolí ne, ty mají data ze `seed.sql`)
- `lib/demo-accounts.mjs` – seznam demo účtů; `lib/demo-account.ts` – přeložení přihlašovacího jména na účet a kdo je provozovatel; `lib/demo-provision.mjs` – založení účtů v `neon_auth`; `lib/admin.ts` – dotazy administrace
- `tests/` – `node --test`, bez databáze (nic po sobě v demo datech nenechávají)

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole (Postgres, Auth, Storage)
npm install
npm run db:migrate
npm run db:seed              # demo účty + ukázková data (potřebuje DEMO_PASSWORD)
npm run db:reset             # smaže data appky a nahraje výchozí sadu znovu (jako tlačítko „Přegenerovat demo data“)
npm run dev
npm test && npm run lint && npm run build
```

Docker: `docker build -t obrazy-p2p . && docker run -p 3000:3000 --env-file .env.local obrazy-p2p`.

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, build command `npm run vercel-build`, Node 22, proměnné z `.env.example` jako *sensitive*. V Neonu přidat produkční adresu do *Auth → trusted domains*. Postup: `PLAYBOOK.md` v `oom-repa/factory`.

Registrace jen pro pozvané: e-maily nebo domény (`@firma.cz`) z env `ALLOWED_EMAILS` (čárkami, typ *plain*; prázdné = nikdo, přihlášení existujících účtů funguje dál). Kontrolu v `app/api/auth` jde obejít přímým voláním Neon Auth, proto ji skutečně vynucuje blokující webhook Neon Auth `user.before_create` na `https://<adresa appky>/api/neon-auth-webhook` (*Settings → Better Auth → Webhooks*).

Zpětná vazba: v env `FEEDBACK_GITHUB_TOKEN` (sensitive) fine-grained token jen s právem *Issues: write* na repu se zpětnou vazbou; bez něj se zpětná vazba jen uloží do DB.

Demo pro zájemce: každá role má vlastní demo účet, na přihlašovací stránce jsou tlačítka „Vyzkoušet jako …“. Přihlašuje se jménem a heslem `demo`, e-maily jsou jen technické a uživatel je nevidí. Server (`app/api/auth`) jméno přeloží na technický e-mail a heslo z env `DEMO_PASSWORD` (ve Vercelu typ sensitive, aspoň 8 znaků).

| Jméno / heslo | Role a data ze seedu |
| --- | --- |
| `vlastnik.vera` / `demo` | vlastnice Věra Vlastníková: 4 obrazy, čekající žádosti (od Zbyňka a od Jana s výměnou) |
| `zajemce.zbynek` / `demo` | zájemce Zbyněk Zájemný: jedna schválená zápůjčka (domluveno, kontakty viditelné) |
| `provozovatel` / `demo` | provozovatelka Dana Demová: administrace `/administrace` |

Skryté aliasy (na stránce nejsou): `demo` / `demo` = provozovatel, dřívější `demo1`–`demo3` = vlastník, zájemce, provozovatel.

**Demo účty se zakládají samy**, nic se neregistruje ani nespouští ručně:
- Při produkčním buildu (`vercel-build`: migrace → `scripts/demo-setup.mjs` → `next build`) se účty idempotentně zapíšou přímo do schématu `neon_auth` (Neon Auth = Managed Better Auth, uživatelé žijí v databázi appky): uživatel s ověřeným e-mailem + credential účet s hashem hesla ve formátu Better Auth (scrypt, `salt:hash`). Nezávisí to na trusted domains, webhooku `user.before_create` ani na ověřování e-mailu. Když se `DEMO_PASSWORD` změní, heslo se při dalším buildu srovná. Spolu s nimi vzniknou fiktivní sousedé Jan a Eva (bez hesla), pak `seed.sql` a fotky do Object Storage.
- Pojistka: když demo účet při přihlášení chybí, server ho založí těsně před přihlášením (`lib/demo-ensure.ts`).
- Chyba v `demo-setup` build nezastaví (jen se zaloguje).

Role se odvozuje jen z e-mailu, v appce ji nejde změnit. Další provozovatele jde přidat env `OPERATOR_EMAILS`. Demo účty jsou sdílené: kdo přijme žádost nebo posune zápůjčku, změní data i dalším. Výchozí stav vrátí tlačítko „Přegenerovat demo data“ (administrace nebo `/o-demu`).

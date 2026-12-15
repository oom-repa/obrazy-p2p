-- Fiktivní ukázková data: 8 obrazů od 3 uživatelů + 1 běžící zápůjčka, k tomu data demo účtů rolí
-- (vlastnik.vera a zajemce.zbynek, druhý blok dole). Fotky jsou vlastní generované obrázky v seed/photos.
-- Spouští se samo při produkčním buildu (scripts/demo-setup.mjs), který předtím v neon_auth založí
-- demo účty (demo@ = provozovatel, vlastnik@, zajemce@) i fiktivní sousedy jan@ a eva@obrazy-p2p-demo.cz.
-- Oba bloky jsou idempotentní: když data už jsou, přeskočí se. Data (datumy) jsou relativní k dnešku.
-- „Přegenerovat demo data“ (lib/demo-reset.mjs) nejdřív smaže data appky a pak tenhle soubor spustí znovu.
-- Jen vymyšlená data bez testovacích zbytků (hlídá tests/demo-reset.test.ts).
DO $$
DECLARE
  demo text := (SELECT id::text FROM neon_auth."user" WHERE email = 'demo@obrazy-p2p-demo.cz');
  jan text := (SELECT id::text FROM neon_auth."user" WHERE email = 'jan@obrazy-p2p-demo.cz');
  eva text := (SELECT id::text FROM neon_auth."user" WHERE email = 'eva@obrazy-p2p-demo.cz');
  lent uuid;
BEGIN
  IF demo IS NULL OR jan IS NULL OR eva IS NULL THEN
    RAISE NOTICE 'seed: chybí uživatelé demo@, jan@ nebo eva@obrazy-p2p-demo.cz (založí je scripts/demo-setup.mjs)';
    RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM artworks WHERE owner_id IN (demo, jan, eva)) THEN
    RAISE NOTICE 'seed: data už existují';
    RETURN;
  END IF;

  INSERT INTO profiles (user_id, name, email, phone) VALUES
    (demo, 'Dana Demová', 'demo@obrazy-p2p-demo.cz', '+420 600 000 001'),
    (jan, 'Jan Vymyšlený', 'jan@obrazy-p2p-demo.cz', '+420 600 000 002'),
    (eva, 'Eva Ukázková', 'eva@obrazy-p2p-demo.cz', '+420 600 000 003')
  ON CONFLICT (user_id) DO UPDATE SET name = EXCLUDED.name, phone = EXCLUDED.phone;

  WITH new_artworks AS (
    INSERT INTO artworks (owner_id, title, author, width_cm, height_cm, technique, value_band, city, description) VALUES
      (jan, 'Rudý soumrak', 'J. Vymyšlený', 70, 90, 'akryl', '5-20', 'Praha', 'Velká barevná plocha do obýváku, teplé tóny.'),
      (jan, 'Kompozice s modrou', '', 60, 60, 'olej', '20-100', 'Praha', 'Geometrická abstrakce, rám z bílého dřeva.'),
      (eva, 'Krajina u řeky', 'Eva Ukázková', 100, 70, 'olej', '20-100', 'Brno', 'Večerní krajina, hodí se nad pohovku.'),
      (eva, 'Modré ráno', 'Eva Ukázková', 45, 32, 'akvarel', 'do5', 'Brno', 'Akvarel pod sklem, menší formát.'),
      (demo, 'Kruhy', 'Neznámý autor', 50, 50, 'grafika', '5-20', 'Praha', 'Sítotisk, číslovaný 12/50.'),
      (demo, 'Pruhy', '', 120, 72, 'akryl', '5-20', 'Plzeň', 'Široký formát do chodby nebo kanceláře.'),
      (jan, 'Město v mlze', 'J. Vymyšlený', 60, 43, 'fotografie', 'do5', 'Praha', 'Černobílá fotografie, adjustovaná v paspartě.'),
      (eva, 'Květiny', '', 40, 56, 'akvarel', 'do5', 'Plzeň', 'Jemný akvarel do ložnice.')
    RETURNING id, title
  )
  INSERT INTO artwork_photos (artwork_id, storage_key, position)
  SELECT id, 'seed/' || CASE title
      WHEN 'Rudý soumrak' THEN '01-rudy-soumrak' WHEN 'Kompozice s modrou' THEN '02-kompozice'
      WHEN 'Krajina u řeky' THEN '03-krajina-u-reky' WHEN 'Modré ráno' THEN '04-modre-rano'
      WHEN 'Kruhy' THEN '05-kruhy' WHEN 'Pruhy' THEN '06-pruhy'
      WHEN 'Město v mlze' THEN '07-mesto-v-mlze' ELSE '08-kvetiny' END || '.jpg', 0
  FROM new_artworks;

  -- Běžící zápůjčka: Dana má skoro půl roku doma Janův „Rudý soumrak“ (konec za pár dní → štítek „Blíží se konec“).
  -- Všechna data jsou relativní k dnešku, aby ukázka po přegenerování nikdy nevypadala zastarale.
  SELECT id INTO lent FROM artworks WHERE owner_id = jan AND title = 'Rudý soumrak';
  INSERT INTO loans (artwork_id, lender_id, borrower_id, duration_months, status, agreed_at, handed_over_at, created_at)
    VALUES (lent, jan, demo, 6, 'handed_over', current_date - 178, current_date - 175, now() - interval '178 days');
  UPDATE artworks SET status = 'lent' WHERE id = lent;
END $$;

-- Demo účty rolí (lib/demo-accounts.mjs): vlastnik.vera (Věra Vlastníková) má několik obrazů a čekající žádosti,
-- zajemce.zbynek (Zbyněk Zájemný) má jednu schválenou zápůjčku (domluveno, kontakty vidí obě strany). provozovatel (Dana Demová) má administraci.
DO $$
DECLARE
  vlastnik text := (SELECT id::text FROM neon_auth."user" WHERE email = 'vlastnik@obrazy-p2p-demo.cz');
  zajemce text := (SELECT id::text FROM neon_auth."user" WHERE email = 'zajemce@obrazy-p2p-demo.cz');
  jan text := (SELECT id::text FROM neon_auth."user" WHERE email = 'jan@obrazy-p2p-demo.cz');
  jezero uuid;
  kruhy uuid;
  kviti uuid;
  kompozice uuid;
  accepted uuid;
BEGIN
  IF vlastnik IS NULL OR zajemce IS NULL THEN
    RAISE NOTICE 'seed: demo účty rolí přeskočeny – chybí vlastnik@ nebo zajemce@obrazy-p2p-demo.cz';
    RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM artworks WHERE owner_id = vlastnik) THEN
    RAISE NOTICE 'seed: data demo účtů rolí už existují';
    RETURN;
  END IF;

  INSERT INTO profiles (user_id, name, email, phone) VALUES
    (vlastnik, 'Věra Vlastníková', 'vlastnik@obrazy-p2p-demo.cz', '+420 600 000 004'),
    (zajemce, 'Zbyněk Zájemný', 'zajemce@obrazy-p2p-demo.cz', '+420 600 000 005')
  ON CONFLICT (user_id) DO UPDATE SET name = EXCLUDED.name, phone = EXCLUDED.phone;

  WITH new_artworks AS (
    INSERT INTO artworks (owner_id, title, author, width_cm, height_cm, technique, value_band, city, description) VALUES
      (vlastnik, 'Ranní jezero', 'V. Vlastníková', 50, 35, 'akvarel', 'do5', 'Praha', 'Akvarel v tenkém dubovém rámu, klidné ranní světlo.'),
      (vlastnik, 'Tečky a kruhy', '', 60, 60, 'grafika', '5-20', 'Praha', 'Sítotisk z malé edice, hodí se do pracovny.'),
      (vlastnik, 'Polní kvítí', 'V. Vlastníková', 40, 55, 'akvarel', 'do5', 'Praha', 'Jemné barvy, ideální do ložnice.'),
      (vlastnik, 'Modrá geometrie', '', 80, 80, 'akryl', '20-100', 'Praha', 'Výrazná abstrakce na plátně, bez rámu.')
    RETURNING id, title
  )
  INSERT INTO artwork_photos (artwork_id, storage_key, position)
  SELECT id, 'seed/' || CASE title
      WHEN 'Ranní jezero' THEN '04-modre-rano' WHEN 'Tečky a kruhy' THEN '05-kruhy'
      WHEN 'Polní kvítí' THEN '08-kvetiny' ELSE '02-kompozice' END || '.jpg', 0
  FROM new_artworks;

  SELECT id INTO jezero FROM artworks WHERE owner_id = vlastnik AND title = 'Ranní jezero';
  SELECT id INTO kruhy FROM artworks WHERE owner_id = vlastnik AND title = 'Tečky a kruhy';
  SELECT id INTO kviti FROM artworks WHERE owner_id = vlastnik AND title = 'Polní kvítí';

  -- Čekající žádost zájemce u vlastníka: vlastník ji přijme a oba uvidí kontakty.
  INSERT INTO loan_requests (artwork_id, requester_id, message, duration_months, created_at) VALUES
    (jezero, zajemce, 'Dobrý den, jezero by se krásně hodilo nad komodu v předsíni. Na tři měsíce, předání kdykoli o víkendu.', 3,
     now() - interval '1 day');

  -- Čekající žádost od Jana s nabídkou výměny (když Jan v databázi je).
  IF jan IS NOT NULL THEN
    SELECT id INTO kompozice FROM artworks WHERE owner_id = jan AND title = 'Kompozice s modrou' AND status = 'available';
    INSERT INTO loan_requests (artwork_id, requester_id, message, offered_artwork_id, duration_months, created_at) VALUES
      (kruhy, jan, 'Kruhy by mi sedly do pracovny. Nabízím na oplátku svou Kompozici s modrou.', kompozice, 6,
       now() - interval '2 days');
  END IF;

  -- Schválená zápůjčka zájemce: Polní kvítí, domluveno před třemi dny, zatím nepředáno.
  INSERT INTO loan_requests (artwork_id, requester_id, message, duration_months, status, created_at)
    VALUES (kviti, zajemce, 'Rád bych si kvítí pověsil na jaře do ložnice.', 6, 'accepted', now() - interval '5 days')
    RETURNING id INTO accepted;
  INSERT INTO loans (artwork_id, request_id, lender_id, borrower_id, duration_months, status, agreed_at, created_at)
    VALUES (kviti, accepted, vlastnik, zajemce, 6, 'agreed', current_date - 3, now() - interval '3 days');
  UPDATE artworks SET status = 'lent' WHERE id = kviti;
END $$;

-- Fiktivní ukázková data: 8 obrazů od 3 uživatelů + 1 běžící zápůjčka.
-- Fotky jsou vlastní generované obrázky v seed/photos (nahraje je scripts/seed.mjs).
-- Předpoklad: v appce jsou zaregistrované účty demo@, jan@ a eva@obrazy-p2p-demo.cz.
-- Spouští se jednou: npm run db:seed.
DO $$
DECLARE
  demo text := (SELECT id::text FROM neon_auth."user" WHERE email = 'demo@obrazy-p2p-demo.cz');
  jan text := (SELECT id::text FROM neon_auth."user" WHERE email = 'jan@obrazy-p2p-demo.cz');
  eva text := (SELECT id::text FROM neon_auth."user" WHERE email = 'eva@obrazy-p2p-demo.cz');
  lent uuid;
BEGIN
  IF demo IS NULL OR jan IS NULL OR eva IS NULL THEN
    RAISE EXCEPTION 'Nejdřív zaregistrujte demo@, jan@ a eva@obrazy-p2p-demo.cz';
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

  -- Běžící zápůjčka: Dana má od června doma Janův „Rudý soumrak“ (konec v prosinci → badge „Blíží se konec“).
  SELECT id INTO lent FROM artworks WHERE owner_id = jan AND title = 'Rudý soumrak';
  INSERT INTO loans (artwork_id, lender_id, borrower_id, duration_months, status, agreed_at, handed_over_at)
    VALUES (lent, jan, demo, 6, 'handed_over', '2026-06-10', '2026-06-15');
  UPDATE artworks SET status = 'lent' WHERE id = lent;
END $$;

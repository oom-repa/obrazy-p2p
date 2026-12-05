-- Obrazy: profily, obrazy s fotkami, žádosti o zápůjčku, zápůjčky, hodnocení.
-- Uživatelé žijí v neon_auth (Neon Auth); tady jen jejich id jako text.
-- Oprávnění („RLS“ ze zadání) hlídá server (lib/access.ts, app/actions.ts, lib/queries.ts).

CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE TABLE profiles (
  user_id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE artworks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id text NOT NULL,
  title text NOT NULL,
  author text NOT NULL DEFAULT '',
  width_cm integer NOT NULL CHECK (width_cm > 0),
  height_cm integer NOT NULL CHECK (height_cm > 0),
  technique text NOT NULL CHECK (technique IN ('olej', 'akryl', 'akvarel', 'grafika', 'fotografie', 'jine')),
  value_band text NOT NULL CHECK (value_band IN ('do5', '5-20', '20-100', 'nad100')),
  city text NOT NULL,
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'lent', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX artworks_catalog ON artworks (status, city);
CREATE INDEX artworks_owner ON artworks (owner_id);

CREATE TABLE artwork_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  artwork_id uuid NOT NULL REFERENCES artworks (id) ON DELETE CASCADE,
  storage_key text NOT NULL,
  position integer NOT NULL DEFAULT 0
);
CREATE INDEX artwork_photos_artwork ON artwork_photos (artwork_id, position);

CREATE TABLE loan_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  artwork_id uuid NOT NULL REFERENCES artworks (id) ON DELETE CASCADE,
  requester_id text NOT NULL,
  message text NOT NULL DEFAULT '',
  offered_artwork_id uuid REFERENCES artworks (id) ON DELETE SET NULL, -- nabídka výměny
  duration_months integer NOT NULL CHECK (duration_months IN (1, 3, 6)),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX loan_requests_artwork ON loan_requests (artwork_id, status);
CREATE INDEX loan_requests_requester ON loan_requests (requester_id);

CREATE TABLE loans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  artwork_id uuid NOT NULL REFERENCES artworks (id) ON DELETE CASCADE,
  request_id uuid REFERENCES loan_requests (id),
  lender_id text NOT NULL,
  borrower_id text NOT NULL,
  -- U výměny obraz, který naopak půjčuje vypůjčitel vlastníkovi (oba jsou „právě půjčeno“).
  exchanged_artwork_id uuid REFERENCES artworks (id) ON DELETE SET NULL,
  duration_months integer NOT NULL,
  status text NOT NULL DEFAULT 'agreed' CHECK (status IN ('agreed', 'handed_over', 'returned')),
  agreed_at date NOT NULL DEFAULT current_date,
  handed_over_at date,
  returned_at date,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- Obraz může být jen v jedné běžící zápůjčce.
CREATE UNIQUE INDEX loans_one_active ON loans (artwork_id) WHERE status <> 'returned';
CREATE INDEX loans_lender ON loans (lender_id);
CREATE INDEX loans_borrower ON loans (borrower_id);

CREATE TABLE reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id uuid NOT NULL REFERENCES loans (id) ON DELETE CASCADE,
  from_user text NOT NULL,
  to_user text NOT NULL,
  thumbs_up boolean NOT NULL,
  comment text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (loan_id, from_user)
);
CREATE INDEX reviews_to_user ON reviews (to_user);

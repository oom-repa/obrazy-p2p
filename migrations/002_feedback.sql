-- Zpětná vazba z appky: tlačítko „Zpětná vazba“ (chyba / nápad / dojem) a cílené otázky
-- (jistota u žádostí a nových obrazů, prázdný katalog). Zároveň jde jako issue do soukromého repa (lib/feedback.ts).

CREATE TABLE feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('bug', 'idea', 'impression', 'question')),
  -- Otázka ve správnou chvíli: klíč otázky (lib/feedback.ts QUESTIONS), palec a k čemu se vztahuje.
  question text,
  thumbs_up boolean,
  subject_type text CHECK (subject_type IN ('request', 'artwork')),
  subject_id uuid,
  message text NOT NULL DEFAULT '',
  who text NOT NULL DEFAULT '',        -- „Kdo jste“ (demo účet je sdílený)
  ref text NOT NULL DEFAULT '',        -- ?od=jmeno z cookie
  page_url text NOT NULL DEFAULT '',
  app_version text NOT NULL DEFAULT '',
  user_id text,
  user_email text NOT NULL DEFAULT '',
  user_role text NOT NULL DEFAULT '',
  user_agent text NOT NULL DEFAULT '',
  viewport text NOT NULL DEFAULT '',
  last_error text NOT NULL DEFAULT '',
  github_issue_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX feedback_subject ON feedback (subject_type, subject_id);
CREATE INDEX feedback_created ON feedback (created_at DESC);

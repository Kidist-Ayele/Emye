-- 0001: initial schema. Mirrors the JSON snapshot model (store.Data) one table per map.
-- Ids are the server's random hex strings, kept as text so imported snapshots keep their ids.

CREATE TABLE services (
    id          text PRIMARY KEY,
    name        text NOT NULL,
    kind        text NOT NULL CHECK (kind IN ('one_stop_centre', 'legal_aid', 'health', 'police', 'shelter')),
    city        text NOT NULL DEFAULT '',
    phone       text NOT NULL DEFAULT '',
    hours       text NOT NULL DEFAULT '',
    description text NOT NULL DEFAULT ''
);

-- Anonymous survivor accounts. Nickname and email are optional (POST /api/profile).
CREATE TABLE survivors (
    id                  text PRIMARY KEY,
    nickname            text NOT NULL DEFAULT '',
    email               text NOT NULL DEFAULT '',
    email_notifications boolean NOT NULL DEFAULT false,
    created_at          timestamptz NOT NULL
);

CREATE TABLE staff (
    id            text PRIMARY KEY,
    username      text NOT NULL UNIQUE,
    password_hash text NOT NULL DEFAULT '', -- PBKDF2-SHA256; empty = cannot sign in until seeded
    role          text NOT NULL CHECK (role IN ('therapist', 'religious', 'partner')),
    display_name  text NOT NULL,
    faith_path    text NOT NULL DEFAULT '',
    service_id    text REFERENCES services (id),
    online        boolean NOT NULL DEFAULT false,
    CHECK (role <> 'partner' OR service_id IS NOT NULL)
);

-- Only SHA-256 hashes of bearer tokens are stored. Survivor tokens never expire
-- (the anonymous token is her only identity); staff tokens do.
CREATE TABLE auth_tokens (
    token_hash  text PRIMARY KEY,
    survivor_id text REFERENCES survivors (id) ON DELETE CASCADE,
    staff_id    text REFERENCES staff (id) ON DELETE CASCADE,
    created_at  timestamptz NOT NULL DEFAULT now(),
    expires_at  timestamptz,
    CHECK ((survivor_id IS NULL) <> (staff_id IS NULL))
);
CREATE INDEX auth_tokens_expires_at_idx ON auth_tokens (expires_at) WHERE expires_at IS NOT NULL;

CREATE TABLE sessions (
    id              text PRIMARY KEY,
    survivor_id     text NOT NULL REFERENCES survivors (id) ON DELETE CASCADE,
    nickname        text NOT NULL,
    counsellor_type text NOT NULL CHECK (counsellor_type IN ('therapist', 'religious')),
    faith_path      text NOT NULL CHECK (faith_path IN ('orthodox', 'muslim', 'protestant', 'catholic', 'neutral')),
    mode            text NOT NULL CHECK (mode IN ('chat', 'audio')),
    status          text NOT NULL CHECK (status IN ('waiting', 'active', 'closed')),
    priority        text NOT NULL CHECK (priority IN ('normal', 'crisis')),
    staff_id        text REFERENCES staff (id) ON DELETE SET NULL,
    staff_name      text NOT NULL DEFAULT '',
    created_at      timestamptz NOT NULL
);
CREATE INDEX sessions_survivor_id_idx ON sessions (survivor_id);
CREATE INDEX sessions_status_idx ON sessions (status);

-- Chat text only: WebRTC signalling is relayed live and never stored.
CREATE TABLE messages (
    seq        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- keeps send order
    id         text NOT NULL UNIQUE,
    session_id text NOT NULL REFERENCES sessions (id) ON DELETE CASCADE,
    sender     text NOT NULL CHECK (sender IN ('survivor', 'staff')),
    kind       text NOT NULL DEFAULT 'text' CHECK (kind = 'text'),
    body       text NOT NULL,
    created_at timestamptz NOT NULL
);
CREATE INDEX messages_session_id_idx ON messages (session_id, seq);

CREATE TABLE crisis_alerts (
    id             text PRIMARY KEY,
    survivor_id    text NOT NULL REFERENCES survivors (id) ON DELETE CASCADE,
    session_id     text REFERENCES sessions (id) ON DELETE SET NULL,
    created_at     timestamptz NOT NULL,
    follow_up_due  timestamptz NOT NULL,
    marked_safe_at timestamptz,
    followed_up_at timestamptz
);

-- A report goes to exactly one service, only with consent. Withdrawing empties "shared".
CREATE TABLE reports (
    id                 text PRIMARY KEY,
    survivor_id        text NOT NULL REFERENCES survivors (id) ON DELETE CASCADE,
    service_id         text NOT NULL REFERENCES services (id),
    shared             jsonb NOT NULL DEFAULT '{}'::jsonb,
    contact_preference text NOT NULL CHECK (contact_preference IN ('none', 'in_app', 'phone_call')),
    consent_text       text NOT NULL CHECK (consent_text <> ''),
    consent_at         timestamptz NOT NULL,
    status             text NOT NULL CHECK (status IN ('sent', 'received', 'in_progress', 'closed', 'withdrawn')),
    created_at         timestamptz NOT NULL,
    updated_at         timestamptz NOT NULL
);
CREATE INDEX reports_survivor_id_idx ON reports (survivor_id);
CREATE INDEX reports_service_id_idx ON reports (service_id);

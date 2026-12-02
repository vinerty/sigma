CREATE TABLE IF NOT EXISTS science_categories (
    id SERIAL PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS scientists (
    id BIGSERIAL PRIMARY KEY,
    full_name TEXT NOT NULL UNIQUE,
    birth_date DATE,
    biography TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS science_events (
    id BIGSERIAL PRIMARY KEY,
    title TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    event_date DATE NOT NULL,
    category_id INT NOT NULL REFERENCES science_categories (id),
    image_url TEXT NOT NULL DEFAULT '',
    source_url TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS science_events_date_idx ON science_events (event_date);

CREATE TABLE IF NOT EXISTS event_scientists (
    event_id BIGINT NOT NULL REFERENCES science_events (id) ON DELETE CASCADE,
    scientist_id BIGINT NOT NULL REFERENCES scientists (id) ON DELETE CASCADE,
    PRIMARY KEY (event_id, scientist_id)
);

CREATE TABLE IF NOT EXISTS event_favorites (
    user_id BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    event_id BIGINT NOT NULL REFERENCES science_events (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, event_id)
);

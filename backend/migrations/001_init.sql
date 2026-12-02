CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE roles (
    id SMALLSERIAL PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    short_name TEXT NOT NULL,
    role_id SMALLINT NOT NULL REFERENCES roles (id),
    blocked BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE author_profiles (
    user_id BIGINT PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    initials TEXT NOT NULL,
    degree TEXT NOT NULL DEFAULT '',
    position TEXT NOT NULL DEFAULT '',
    organization TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    field TEXT NOT NULL DEFAULT '',
    bio TEXT NOT NULL DEFAULT '',
    interests TEXT NOT NULL DEFAULT '',
    orcid TEXT NOT NULL DEFAULT '',
    citations INT NOT NULL DEFAULT 0,
    h_index INT NOT NULL DEFAULT 0
);

CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE articles (
    id BIGSERIAL PRIMARY KEY,
    manuscript_code TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    abstract TEXT NOT NULL,
    body TEXT NOT NULL DEFAULT '',
    category_id INT NOT NULL REFERENCES categories (id),
    publication_type TEXT NOT NULL DEFAULT 'Исследовательская статья',
    status TEXT NOT NULL,
    doi TEXT NOT NULL DEFAULT '',
    reads INT NOT NULL DEFAULT 0,
    file_name TEXT NOT NULL DEFAULT '',
    file_path TEXT NOT NULL DEFAULT '',
    created_by BIGINT NOT NULL REFERENCES users (id),
    submitted_at TIMESTAMPTZ,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT articles_status_chk CHECK (
        status IN (
            'Черновик',
            'Отправлена',
            'На рассмотрении',
            'На рецензировании',
            'Требуются исправления',
            'Повторно отправлена',
            'Одобрена',
            'Отклонена',
            'Опубликована'
        )
    )
);

CREATE TABLE article_authors (
    article_id BIGINT NOT NULL REFERENCES articles (id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users (id),
    author_order INT NOT NULL,
    corresponding BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (article_id, user_id)
);

CREATE TABLE keywords (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE article_keywords (
    article_id BIGINT NOT NULL REFERENCES articles (id) ON DELETE CASCADE,
    keyword_id INT NOT NULL REFERENCES keywords (id),
    PRIMARY KEY (article_id, keyword_id)
);

CREATE TABLE article_versions (
    id BIGSERIAL PRIMARY KEY,
    article_id BIGINT NOT NULL REFERENCES articles (id) ON DELETE CASCADE,
    version INT NOT NULL,
    title TEXT NOT NULL,
    abstract TEXT NOT NULL,
    body TEXT NOT NULL,
    file_name TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (article_id, version)
);

CREATE TABLE article_status_history (
    id BIGSERIAL PRIMARY KEY,
    article_id BIGINT NOT NULL REFERENCES articles (id) ON DELETE CASCADE,
    from_status TEXT,
    to_status TEXT NOT NULL,
    actor_id BIGINT REFERENCES users (id),
    comment TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE reviews (
    id BIGSERIAL PRIMARY KEY,
    article_id BIGINT NOT NULL REFERENCES articles (id) ON DELETE CASCADE,
    reviewer_id BIGINT REFERENCES users (id),
    deadline DATE,
    decision TEXT NOT NULL DEFAULT 'Ожидается',
    comment TEXT NOT NULL DEFAULT '',
    score INT,
    draft BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT reviews_decision_chk CHECK (
        decision IN ('Ожидается', 'Принять', 'Требуются исправления', 'Отклонить')
    ),
    CONSTRAINT reviews_score_chk CHECK (score IS NULL OR score BETWEEN 1 AND 5)
);

CREATE TABLE notifications (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    target TEXT NOT NULL DEFAULT 'profile',
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    actor_id BIGINT REFERENCES users (id),
    action TEXT NOT NULL,
    entity TEXT NOT NULL,
    entity_id TEXT NOT NULL DEFAULT '',
    details TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE refresh_tokens (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX users_role_idx ON users (role_id);
CREATE INDEX articles_status_idx ON articles (status);
CREATE INDEX articles_category_idx ON articles (category_id);
CREATE INDEX articles_published_idx ON articles (published_at DESC);
CREATE INDEX articles_title_trgm ON articles USING GIN (title gin_trgm_ops);
CREATE INDEX article_authors_user_idx ON article_authors (user_id);
CREATE INDEX reviews_reviewer_idx ON reviews (reviewer_id);
CREATE INDEX reviews_article_idx ON reviews (article_id);
CREATE INDEX notifications_user_idx ON notifications (user_id, created_at DESC);
CREATE INDEX audit_logs_created_idx ON audit_logs (created_at DESC);
CREATE INDEX keywords_name_trgm ON keywords USING GIN (name gin_trgm_ops);

DELETE FROM reviews
WHERE article_id IN (
    SELECT id FROM articles
    WHERE manuscript_code IN ('SIGMA–2025–0163', 'SIGMA–2025–0180')
);

UPDATE articles
SET status = 'Отправлена', updated_at = NOW()
WHERE manuscript_code IN ('SIGMA–2025–0163', 'SIGMA–2025–0180')
  AND status <> 'Опубликована';

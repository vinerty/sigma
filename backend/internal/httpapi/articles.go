package httpapi

import (
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"
	"github.com/sigma/portal/internal/status"
)

type articleDTO struct {
	ID              int64    `json:"id"`
	Title           string   `json:"title"`
	Author          string   `json:"author"`
	Category        string   `json:"category"`
	Date            string   `json:"date"`
	Citations       int      `json:"citations"`
	Organization    string   `json:"organization"`
	Abstract        string   `json:"abstract"`
	Status          string   `json:"status"`
	ManuscriptCode  string   `json:"manuscriptCode"`
	Keywords        []string `json:"keywords"`
	Body            string   `json:"body,omitempty"`
	DOI             string   `json:"doi"`
	FileName        string   `json:"fileName"`
	PublicationType string   `json:"publicationType"`
}

func (s *Server) categories(c *gin.Context) {
	rows, err := s.db.Query(c.Request.Context(), `
		SELECT c.code, c.name, COUNT(a.id) FILTER (WHERE a.status = 'Опубликована')
		FROM categories c
		LEFT JOIN articles a ON a.category_id = c.id
		GROUP BY c.id
		ORDER BY c.code`)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось получить направления")
		return
	}
	defer rows.Close()
	list := []gin.H{}
	for rows.Next() {
		var code, name string
		var count int
		if err := rows.Scan(&code, &name, &count); err != nil {
			fail(c, http.StatusInternalServerError, "Не удалось получить направления")
			return
		}
		list = append(list, gin.H{"code": code, "name": name, "count": count, "label": fmt.Sprintf("%d %s", count, plural(count, "публикация", "публикации", "публикаций"))})
	}
	ok(c, list)
}

func (s *Server) listArticles(c *gin.Context) {
	actor, logged := actorFrom(c)
	includePrivate := c.Query("mine") == "1" && logged
	q := strings.TrimSpace(c.Query("q"))
	category := strings.TrimSpace(c.Query("category"))
	statusFilter := strings.TrimSpace(c.Query("status"))
	year, _ := strconv.Atoi(c.Query("year"))
	sort := c.Query("sort")
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("pageSize", "20"))
	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 50 {
		pageSize = 20
	}
	pattern := likePattern(q)
	if q == "" {
		pattern = ""
	}
	order := "COALESCE(a.published_at, a.submitted_at, a.created_at) DESC"
	if sort == "citations" {
		order = "(SELECT COUNT(*) FROM citations ci WHERE ci.cited_article_id = a.id) DESC, COALESCE(a.published_at, a.submitted_at, a.created_at) DESC"
	}
	where := `WHERE ($1 = '' OR a.title ILIKE $1 ESCAPE '\' OR a.abstract ILIKE $1 ESCAPE '\' OR EXISTS (
			SELECT 1 FROM article_authors aa JOIN users u ON u.id = aa.user_id
			WHERE aa.article_id = a.id AND (u.full_name ILIKE $1 ESCAPE '\' OR u.short_name ILIKE $1 ESCAPE '\')
		) OR EXISTS (
			SELECT 1 FROM article_keywords ak JOIN keywords k ON k.id = ak.keyword_id
			WHERE ak.article_id = a.id AND k.name ILIKE $1 ESCAPE '\'
		))
		AND ($2 = '' OR c.name = $2)
		AND ($3 = 0 OR EXTRACT(YEAR FROM COALESCE(a.published_at, a.submitted_at, a.created_at)) = $3)
		AND ($4 = '' OR a.status = $4)`
	args := []any{pattern, category, year, statusFilter}
	var types []string
	for _, part := range strings.Split(c.Query("type"), ",") {
		part = strings.TrimSpace(part)
		if part != "" {
			types = append(types, part)
		}
	}
	var typeArg any
	if len(types) > 0 {
		typeArg = types
	}
	typePos := len(args) + 1
	args = append(args, typeArg)
	where += fmt.Sprintf(" AND ($%d::text[] IS NULL OR a.publication_type = ANY($%d))", typePos, typePos)
	if includePrivate {
		pos := len(args) + 1
		where += fmt.Sprintf(` AND (a.created_by = $%d OR EXISTS (SELECT 1 FROM article_authors aa WHERE aa.article_id = a.id AND aa.user_id = $%d))`, pos, pos)
		args = append(args, actor.ID)
	} else if logged && actor.Role == "reviewer" && c.Query("assigned") == "1" {
		pos := len(args) + 1
		where += fmt.Sprintf(` AND EXISTS (SELECT 1 FROM reviews r WHERE r.article_id = a.id AND r.reviewer_id = $%d)`, pos)
		args = append(args, actor.ID)
	} else {
		where += ` AND a.status = 'Опубликована'`
	}
	var total int
	countSQL := `SELECT COUNT(*) FROM articles a JOIN categories c ON c.id = a.category_id ` + where
	if err := s.db.QueryRow(c.Request.Context(), countSQL, args...).Scan(&total); err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось получить публикации")
		return
	}
	args = append(args, pageSize, (page-1)*pageSize)
	query := fmt.Sprintf(`SELECT %s FROM articles a JOIN categories c ON c.id = a.category_id %s ORDER BY %s LIMIT $%d OFFSET $%d`, articleSelect(), where, order, len(args)-1, len(args))
	rows, err := s.db.Query(c.Request.Context(), query, args...)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось получить публикации")
		return
	}
	defer rows.Close()
	list := []articleDTO{}
	for rows.Next() {
		item, err := scanArticle(rows, false)
		if err != nil {
			fail(c, http.StatusInternalServerError, "Не удалось получить публикации")
			return
		}
		list = append(list, item)
	}
	ok(c, gin.H{"items": list, "total": total, "page": page, "pageSize": pageSize})
}

func (s *Server) getArticle(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		fail(c, http.StatusBadRequest, "Некорректный идентификатор")
		return
	}
	row := s.db.QueryRow(c.Request.Context(), `SELECT `+articleSelect()+` FROM articles a JOIN categories c ON c.id = a.category_id WHERE a.id = $1`, id)
	item, createdBy, err := scanArticleRow(row, true)
	if err != nil {
		fail(c, http.StatusNotFound, "Публикация не найдена")
		return
	}
	if item.Status != status.Published && !s.canReadPrivate(c, id, createdBy) {
		fail(c, http.StatusNotFound, "Публикация не найдена")
		return
	}
	ok(c, item)
}

func (s *Server) canReadPrivate(c *gin.Context, articleID, createdBy int64) bool {
	actor, ok := actorFrom(c)
	if !ok {
		return false
	}
	if actor.Role == "admin" || actor.ID == createdBy {
		return true
	}
	var allowed bool
	_ = s.db.QueryRow(c.Request.Context(), `
		SELECT EXISTS(SELECT 1 FROM article_authors WHERE article_id = $1 AND user_id = $2)
		OR EXISTS(SELECT 1 FROM reviews WHERE article_id = $1 AND reviewer_id = $2)`, articleID, actor.ID).Scan(&allowed)
	return allowed
}

func (s *Server) createArticle(c *gin.Context) {
	var body struct {
		Title           string   `json:"title"`
		Abstract        string   `json:"abstract"`
		Body            string   `json:"body"`
		Category        string   `json:"category"`
		PublicationType string   `json:"publicationType"`
		Keywords        []string `json:"keywords"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		fail(c, http.StatusBadRequest, "Некорректный запрос")
		return
	}
	body.Title = strings.TrimSpace(body.Title)
	body.Abstract = strings.TrimSpace(body.Abstract)
	if body.Title == "" || len([]rune(body.Abstract)) < 40 {
		fail(c, http.StatusBadRequest, "Заполните название и аннотацию (не менее 40 символов)")
		return
	}
	if len([]rune(articleSection(body.Body, "intro"))) < 40 || len([]rune(articleSection(body.Body, "methods"))) < 40 {
		fail(c, http.StatusBadRequest, "Опишите введение и материалы и методы (не менее 40 символов)")
		return
	}
	if body.PublicationType == "" {
		body.PublicationType = "Исследовательская статья"
	}
	actor, _ := actorFrom(c)
	var categoryID int
	if err := s.db.QueryRow(c.Request.Context(), `SELECT id FROM categories WHERE name = $1`, body.Category).Scan(&categoryID); err != nil {
		fail(c, http.StatusBadRequest, "Выберите научное направление")
		return
	}
	var id int64
	var code string
	err := s.db.QueryRow(c.Request.Context(), `
		INSERT INTO articles (manuscript_code, title, abstract, body, category_id, publication_type, status, created_by)
		VALUES ('TMP-' || substr(md5(random()::text), 1, 8), $1, $2, $3, $4, $5, $6, $7)
		RETURNING id`, body.Title, body.Abstract, body.Body, categoryID, body.PublicationType, status.Draft, actor.ID).Scan(&id)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось сохранить рукопись")
		return
	}
	code = fmt.Sprintf("SIGMA–%d–%04d", time.Now().Year(), id)
	_, _ = s.db.Exec(c.Request.Context(), `UPDATE articles SET manuscript_code = $1 WHERE id = $2`, code, id)
	_, _ = s.db.Exec(c.Request.Context(), `INSERT INTO article_authors (article_id, user_id, author_order, corresponding) VALUES ($1,$2,1,TRUE)`, id, actor.ID)
	s.replaceKeywords(c, id, body.Keywords)
	_, _ = s.db.Exec(c.Request.Context(), `INSERT INTO article_versions (article_id, version, title, abstract, body) VALUES ($1,1,$2,$3,$4)`, id, body.Title, body.Abstract, body.Body)
	_, _ = s.db.Exec(c.Request.Context(), `INSERT INTO article_status_history (article_id, to_status, actor_id) VALUES ($1,$2,$3)`, id, status.Draft, actor.ID)
	ok(c, gin.H{"id": id, "manuscriptCode": code, "status": status.Draft})
}

func (s *Server) updateArticle(c *gin.Context) {
	id, found := pathID(c)
	if !found {
		return
	}
	actor, _ := actorFrom(c)
	var owner int64
	var current string
	err := s.db.QueryRow(c.Request.Context(), `SELECT created_by, status FROM articles WHERE id = $1`, id).Scan(&owner, &current)
	if err != nil {
		fail(c, http.StatusNotFound, "Рукопись не найдена")
		return
	}
	if actor.Role != "admin" && actor.ID != owner {
		fail(c, http.StatusForbidden, "Нельзя изменять чужую рукопись")
		return
	}
	if actor.Role != "admin" && current != status.Draft && current != status.Revision {
		fail(c, http.StatusForbidden, "Рукопись уже нельзя редактировать")
		return
	}
	var body struct {
		Title    string   `json:"title"`
		Abstract string   `json:"abstract"`
		Text     string   `json:"body"`
		Category string   `json:"category"`
		Keywords []string `json:"keywords"`
	}
	if err := c.ShouldBindJSON(&body); err != nil || strings.TrimSpace(body.Title) == "" {
		fail(c, http.StatusBadRequest, "Укажите название")
		return
	}
	var categoryID int
	if err := s.db.QueryRow(c.Request.Context(), `SELECT id FROM categories WHERE name = $1`, body.Category).Scan(&categoryID); err != nil {
		fail(c, http.StatusBadRequest, "Выберите научное направление")
		return
	}
	_, err = s.db.Exec(c.Request.Context(), `
		UPDATE articles SET title = $1, abstract = $2, body = $3, category_id = $4, updated_at = NOW() WHERE id = $5`,
		strings.TrimSpace(body.Title), strings.TrimSpace(body.Abstract), body.Text, categoryID, id)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось сохранить рукопись")
		return
	}
	s.replaceKeywords(c, id, body.Keywords)
	ok(c, gin.H{"id": id})
}

func (s *Server) submitArticle(c *gin.Context) {
	id, found := pathID(c)
	if !found {
		return
	}
	actor, _ := actorFrom(c)
	var owner int64
	var current, title, abstract, text, fileName string
	err := s.db.QueryRow(c.Request.Context(), `SELECT created_by, status, title, abstract, body, file_name FROM articles WHERE id = $1`, id).Scan(&owner, &current, &title, &abstract, &text, &fileName)
	if err != nil {
		fail(c, http.StatusNotFound, "Рукопись не найдена")
		return
	}
	if actor.ID != owner && actor.Role != "admin" {
		fail(c, http.StatusForbidden, "Нельзя отправить чужую рукопись")
		return
	}
	next := status.Submitted
	if current == status.Revision {
		next = status.Resubmitted
	}
	if actor.Role != "admin" && !status.AuthorMaySet(current, next) {
		fail(c, http.StatusForbidden, "Сейчас рукопись нельзя отправить")
		return
	}
	if err := s.changeStatus(c, id, current, next, actor.ID, "Отправка рукописи"); err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось отправить рукопись")
		return
	}
	_, _ = s.db.Exec(c.Request.Context(), `UPDATE articles SET submitted_at = COALESCE(submitted_at, NOW()) WHERE id = $1`, id)
	var version int
	_ = s.db.QueryRow(c.Request.Context(), `SELECT COALESCE(MAX(version), 0) + 1 FROM article_versions WHERE article_id = $1`, id).Scan(&version)
	_, _ = s.db.Exec(c.Request.Context(), `INSERT INTO article_versions (article_id, version, title, abstract, body, file_name) VALUES ($1,$2,$3,$4,$5,$6)`, id, version, title, abstract, text, fileName)
	ok(c, gin.H{"id": id, "status": next})
}

func (s *Server) changeStatus(c *gin.Context, id int64, from, to string, actorID int64, comment string) error {
	tag, err := s.db.Exec(c.Request.Context(), `
		UPDATE articles
		SET status = $1,
		    updated_at = NOW(),
		    published_at = CASE WHEN $1 = 'Опубликована' THEN COALESCE(published_at, NOW()) ELSE published_at END
		WHERE id = $2`, to, id)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return pgx.ErrNoRows
	}
	_, err = s.db.Exec(c.Request.Context(), `
		INSERT INTO article_status_history (article_id, from_status, to_status, actor_id, comment)
		VALUES ($1,$2,$3,$4,$5)`, id, from, to, actorID, comment)
	return err
}

func (s *Server) replaceKeywords(c *gin.Context, articleID int64, words []string) {
	_, _ = s.db.Exec(c.Request.Context(), `DELETE FROM article_keywords WHERE article_id = $1`, articleID)
	seen := map[string]bool{}
	for _, word := range words {
		word = strings.TrimSpace(strings.ToLower(word))
		if word == "" || seen[word] {
			continue
		}
		seen[word] = true
		_, _ = s.db.Exec(c.Request.Context(), `INSERT INTO keywords (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`, word)
		_, _ = s.db.Exec(c.Request.Context(), `
			INSERT INTO article_keywords (article_id, keyword_id)
			SELECT $1, id FROM keywords WHERE name = $2
			ON CONFLICT DO NOTHING`, articleID, word)
	}
}

func articleSection(body, name string) string {
	marker := "[[" + name + "]]"
	index := strings.Index(body, marker)
	if index < 0 {
		return ""
	}
	rest := strings.TrimSpace(body[index+len(marker):])
	if next := strings.Index(rest, "\n[["); next >= 0 {
		rest = rest[:next]
	}
	return strings.TrimSpace(rest)
}

func articleSelect() string {
	return `a.id, a.title, a.abstract, a.body, a.status, a.doi,
		(SELECT COUNT(*) FROM citations ci WHERE ci.cited_article_id = a.id),
		a.manuscript_code, a.file_name, a.publication_type, a.created_by,
		c.name,
		COALESCE(a.published_at, a.submitted_at, a.created_at),
		COALESCE((SELECT string_agg(u.short_name, ', ' ORDER BY aa.author_order) FROM article_authors aa JOIN users u ON u.id = aa.user_id WHERE aa.article_id = a.id), ''),
		COALESCE((SELECT string_agg(k.name, '|' ORDER BY k.name) FROM article_keywords ak JOIN keywords k ON k.id = ak.keyword_id WHERE ak.article_id = a.id), ''),
		COALESCE((SELECT p.organization FROM article_authors aa JOIN author_profiles p ON p.user_id = aa.user_id WHERE aa.article_id = a.id ORDER BY aa.author_order LIMIT 1), '')`
}

type scannable interface {
	Scan(dest ...any) error
}

func scanArticle(row scannable, withBody bool) (articleDTO, error) {
	item, _, err := scanArticleRow(row, withBody)
	return item, err
}

func scanArticleRow(row scannable, withBody bool) (articleDTO, int64, error) {
	var item articleDTO
	var body, keywords string
	var createdBy int64
	var when time.Time
	err := row.Scan(&item.ID, &item.Title, &item.Abstract, &body, &item.Status, &item.DOI, &item.Citations, &item.ManuscriptCode, &item.FileName, &item.PublicationType, &createdBy, &item.Category, &when, &item.Author, &keywords, &item.Organization)
	if err != nil {
		return item, 0, err
	}
	item.Date = ruDate(when)
	item.Keywords = splitList(keywords)
	if withBody {
		item.Body = body
	}
	return item, createdBy, nil
}

func pathID(c *gin.Context) (int64, bool) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		fail(c, http.StatusBadRequest, "Некорректный идентификатор")
		return 0, false
	}
	return id, true
}

func (s *Server) upload(c *gin.Context) {
	id, found := pathID(c)
	if !found {
		return
	}
	actor, _ := actorFrom(c)
	var owner int64
	var current string
	if err := s.db.QueryRow(c.Request.Context(), `SELECT created_by, status FROM articles WHERE id = $1`, id).Scan(&owner, &current); err != nil {
		fail(c, http.StatusNotFound, "Рукопись не найдена")
		return
	}
	if actor.Role != "admin" && actor.ID != owner {
		fail(c, http.StatusForbidden, "Нельзя загрузить файл к чужой рукописи")
		return
	}
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, s.cfg.MaxUploadMB*1024*1024)
	file, header, err := c.Request.FormFile("file")
	if err != nil {
		fail(c, http.StatusBadRequest, "Выберите файл PDF или DOCX до 30 МБ")
		return
	}
	defer file.Close()
	ext := strings.ToLower(filepath.Ext(header.Filename))
	if ext != ".pdf" && ext != ".docx" && ext != ".doc" {
		fail(c, http.StatusBadRequest, "Допустимы только PDF, DOC и DOCX")
		return
	}
	buf := make([]byte, 8)
	n, _ := io.ReadFull(file, buf)
	if !allowedMagic(ext, buf[:n]) {
		fail(c, http.StatusBadRequest, "Содержимое файла не соответствует расширению")
		return
	}
	name := fmt.Sprintf("%d_%d%s", id, time.Now().Unix(), ext)
	if err := os.MkdirAll(s.cfg.UploadDir, 0o755); err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось сохранить файл")
		return
	}
	target := filepath.Join(s.cfg.UploadDir, name)
	out, err := os.Create(target)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось сохранить файл")
		return
	}
	defer out.Close()
	if _, err := out.Write(buf[:n]); err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось сохранить файл")
		return
	}
	if _, err := io.Copy(out, file); err != nil {
		fail(c, http.StatusBadRequest, "Файл слишком большой или повреждён")
		return
	}
	_, _ = s.db.Exec(c.Request.Context(), `UPDATE articles SET file_name = $1, file_path = $2, updated_at = NOW() WHERE id = $3`, filepath.Base(header.Filename), name, id)
	ok(c, gin.H{"fileName": filepath.Base(header.Filename)})
}

func allowedMagic(ext string, head []byte) bool {
	switch ext {
	case ".pdf":
		return strings.HasPrefix(string(head), "%PDF")
	case ".docx":
		return len(head) >= 4 && head[0] == 'P' && head[1] == 'K'
	case ".doc":
		return len(head) >= 4 && head[0] == 0xD0 && head[1] == 0xCF
	default:
		return false
	}
}

func (s *Server) download(c *gin.Context) {
	id, found := pathID(c)
	if !found {
		return
	}
	var createdBy int64
	var current, stored, original string
	err := s.db.QueryRow(c.Request.Context(), `SELECT created_by, status, file_path, file_name FROM articles WHERE id = $1`, id).Scan(&createdBy, &current, &stored, &original)
	if err != nil || stored == "" {
		fail(c, http.StatusNotFound, "Файл не найден")
		return
	}
	if current != status.Published && !s.canReadPrivate(c, id, createdBy) {
		fail(c, http.StatusNotFound, "Файл не найден")
		return
	}
	stored = filepath.Base(stored)
	full := filepath.Join(s.cfg.UploadDir, stored)
	rel, err := filepath.Rel(s.cfg.UploadDir, full)
	if err != nil || strings.HasPrefix(rel, "..") {
		fail(c, http.StatusNotFound, "Файл не найден")
		return
	}
	if original == "" {
		original = stored
	}
	c.FileAttachment(full, filepath.Base(original))
}

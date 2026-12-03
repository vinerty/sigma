package httpapi

import (
	"net/http"
	"net/mail"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/sigma/portal/internal/auth"
	"github.com/sigma/portal/internal/metrics"
	"github.com/sigma/portal/internal/status"
)

func (s *Server) listAuthors(c *gin.Context) {
	rows, err := s.db.Query(c.Request.Context(), authorSelect()+` ORDER BY u.full_name`)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось получить авторов")
		return
	}
	defer rows.Close()
	list := []gin.H{}
	for rows.Next() {
		item, err := scanAuthor(rows)
		if err != nil {
			fail(c, http.StatusInternalServerError, "Не удалось получить авторов")
			return
		}
		list = append(list, item)
	}
	ok(c, list)
}

func (s *Server) getAuthor(c *gin.Context) {
	id, found := pathID(c)
	if !found {
		return
	}
	row := s.db.QueryRow(c.Request.Context(), authorSelect()+` WHERE u.id = $1`, id)
	item, err := scanAuthor(row)
	if err != nil {
		fail(c, http.StatusNotFound, "Автор не найден")
		return
	}
	ok(c, item)
}

func authorSelect() string {
	return `SELECT u.id, u.full_name, u.email, p.initials, p.degree, p.position, p.organization, p.city, p.field, p.bio, p.interests,
		(SELECT COUNT(*) FROM article_authors aa JOIN articles a ON a.id = aa.article_id WHERE aa.user_id = u.id AND a.status = 'Опубликована'),
		COALESCE((SELECT array_agg(aa.article_id ORDER BY aa.article_id) FROM article_authors aa JOIN articles a ON a.id = aa.article_id WHERE aa.user_id = u.id AND a.status = 'Опубликована'), '{}'),
		COALESCE((
			SELECT array_agg(c.cnt ORDER BY c.cnt DESC)
			FROM (
				SELECT COUNT(ci.citing_article_id)::int AS cnt
				FROM article_authors aa
				JOIN articles a ON a.id = aa.article_id AND a.status = 'Опубликована'
				LEFT JOIN citations ci ON ci.cited_article_id = a.id
				WHERE aa.user_id = u.id
				GROUP BY a.id
			) c
		), ARRAY[]::int[])
		FROM users u JOIN author_profiles p ON p.user_id = u.id `
}

func scanAuthor(row scannable) (gin.H, error) {
	var id int64
	var name, email, initials, degree, position, org, city, field, bio, interests string
	var pubs int
	var articleIDs []int64
	var citationCounts []int32
	err := row.Scan(&id, &name, &email, &initials, &degree, &position, &org, &city, &field, &bio, &interests, &pubs, &articleIDs, &citationCounts)
	if err != nil {
		return nil, err
	}
	if articleIDs == nil {
		articleIDs = []int64{}
	}
	counts := make([]int, len(citationCounts))
	for i, count := range citationCounts {
		counts[i] = int(count)
	}
	return gin.H{
		"id": id, "name": name, "email": email, "initials": initials, "degree": degree,
		"position": position, "org": org, "city": city, "field": field, "bio": bio,
		"interests": splitList(interests), "citations": metrics.Sum(counts), "h": metrics.HIndex(counts), "pubs": pubs,
		"articleIds": articleIDs,
	}, nil
}

func (s *Server) authorArticles(c *gin.Context) {
	id, found := pathID(c)
	if !found {
		return
	}
	rows, err := s.db.Query(c.Request.Context(), `
		SELECT `+articleSelect()+`
		FROM articles a
		JOIN categories c ON c.id = a.category_id
		WHERE a.status = 'Опубликована'
		  AND EXISTS (SELECT 1 FROM article_authors aa WHERE aa.article_id = a.id AND aa.user_id = $1)
		ORDER BY a.published_at DESC NULLS LAST`, id)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось получить публикации автора")
		return
	}
	defer rows.Close()
	list := []articleDTO{}
	for rows.Next() {
		item, err := scanArticle(rows, false)
		if err != nil {
			fail(c, http.StatusInternalServerError, "Не удалось получить публикации автора")
			return
		}
		list = append(list, item)
	}
	ok(c, list)
}

func (s *Server) listReviews(c *gin.Context) {
	actor, _ := actorFrom(c)
	query := `
		SELECT r.id, a.id, a.title, a.manuscript_code, a.status, r.decision, r.comment, r.draft,
		       COALESCE(r.score, 0), COALESCE(to_char(r.deadline, 'YYYY-MM-DD'), ''),
		       COALESCE(u.full_name, ''), COALESCE(r.reviewer_id, 0)
		FROM reviews r
		JOIN articles a ON a.id = r.article_id
		LEFT JOIN users u ON u.id = r.reviewer_id
		WHERE `
	args := []any{}
	switch actor.Role {
	case "admin":
		query += `TRUE`
	case "reviewer":
		query += `r.reviewer_id = $1`
		args = append(args, actor.ID)
	default:
		query += `a.created_by = $1 AND NOT r.draft`
		args = append(args, actor.ID)
	}
	rows, err := s.db.Query(c.Request.Context(), query+` ORDER BY r.updated_at DESC`, args...)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось получить рецензии")
		return
	}
	defer rows.Close()
	list := []gin.H{}
	for rows.Next() {
		item, scanErr := scanReview(rows)
		if scanErr != nil {
			fail(c, http.StatusInternalServerError, "Не удалось получить рецензии")
			return
		}
		list = append(list, item)
	}
	ok(c, list)
}

func scanReview(row scannable) (gin.H, error) {
	var reviewID, articleID, reviewerID int64
	var title, code, articleStatus, decision, comment, deadline, reviewer string
	var draft bool
	var score int
	if err := row.Scan(&reviewID, &articleID, &title, &code, &articleStatus, &decision, &comment, &draft, &score, &deadline, &reviewer, &reviewerID); err != nil {
		return nil, err
	}
	return gin.H{
		"id": reviewID, "articleId": articleID, "title": title, "manuscriptCode": code,
		"articleStatus": articleStatus, "decision": decision, "comment": comment, "draft": draft,
		"score": score, "deadline": deadline, "reviewer": reviewer, "reviewerId": reviewerID,
	}, nil
}

func (s *Server) updateReview(c *gin.Context) {
	id, found := pathID(c)
	if !found {
		return
	}
	actor, _ := actorFrom(c)
	var reviewerID, articleID int64
	err := s.db.QueryRow(c.Request.Context(), `SELECT COALESCE(reviewer_id, 0), article_id FROM reviews WHERE id = $1`, id).Scan(&reviewerID, &articleID)
	if err != nil {
		fail(c, http.StatusNotFound, "Рецензия не найдена")
		return
	}
	if actor.Role != "admin" && actor.ID != reviewerID {
		fail(c, http.StatusForbidden, "Эта рецензия назначена другому эксперту")
		return
	}
	var body struct {
		Decision string `json:"decision"`
		Comment  string `json:"comment"`
		Score    int    `json:"score"`
		Draft    bool   `json:"draft"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		fail(c, http.StatusBadRequest, "Некорректный запрос")
		return
	}
	if body.Decision == "" {
		body.Decision = "Ожидается"
	}
	switch body.Decision {
	case "Ожидается", "Принять", "Требуются исправления", "Отклонить":
	default:
		fail(c, http.StatusBadRequest, "Неизвестное решение")
		return
	}
	if body.Score < 0 || body.Score > 5 {
		fail(c, http.StatusBadRequest, "Оценка должна быть от 1 до 5")
		return
	}
	if !body.Draft && body.Decision != "Ожидается" && strings.TrimSpace(body.Comment) == "" {
		fail(c, http.StatusBadRequest, "Напишите текст рецензии")
		return
	}
	var score any
	if body.Score > 0 {
		score = body.Score
	}
	_, err = s.db.Exec(c.Request.Context(), `
		UPDATE reviews SET decision = $1, comment = $2, score = $3, draft = $4, updated_at = NOW() WHERE id = $5`,
		body.Decision, strings.TrimSpace(body.Comment), score, body.Draft, id)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось сохранить рецензию")
		return
	}
	if !body.Draft && body.Decision != "Ожидается" {
		var current string
		var owner int64
		_ = s.db.QueryRow(c.Request.Context(), `SELECT status, created_by FROM articles WHERE id = $1`, articleID).Scan(&current, &owner)
		next := current
		notice := "Рецензент отправил заключение."
		switch body.Decision {
		case "Требуются исправления":
			next = status.Revision
			notice = "Рецензент вернул рукопись с замечаниями."
		case "Принять":
			if current == status.Reviewing || current == status.Resubmitted {
				next = status.InQueue
			}
			notice = "Рецензент рекомендует принять рукопись. Решение за редакцией."
		case "Отклонить":
			notice = "Рецензент рекомендует отклонить рукопись. Решение за редакцией."
		}
		if next != current {
			_ = s.changeStatus(c, articleID, current, next, actor.ID, body.Decision)
		}
		_, _ = s.db.Exec(c.Request.Context(), `INSERT INTO notifications (user_id, title, body, target) VALUES ($1,$2,$3,'reviews')`, owner, body.Decision, notice)
		_, _ = s.db.Exec(c.Request.Context(), `
			INSERT INTO notifications (user_id, title, body, target)
			SELECT u.id, $1, $2, 'reviews'
			FROM users u JOIN roles r ON r.id = u.role_id
			WHERE r.code = 'admin' AND u.id <> $3`, body.Decision, notice, owner)
	}
	s.audit(c, "review.update", "review", strconv.FormatInt(id, 10), body.Decision)
	ok(c, gin.H{"id": id})
}

func (s *Server) notifications(c *gin.Context) {
	actor, _ := actorFrom(c)
	rows, err := s.db.Query(c.Request.Context(), `
		SELECT id, title, body, target, read_at IS NULL, created_at
		FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 30`, actor.ID)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось получить уведомления")
		return
	}
	defer rows.Close()
	list := []gin.H{}
	for rows.Next() {
		var id int64
		var title, body, target string
		var unread bool
		var created time.Time
		if err := rows.Scan(&id, &title, &body, &target, &unread, &created); err != nil {
			fail(c, http.StatusInternalServerError, "Не удалось получить уведомления")
			return
		}
		list = append(list, gin.H{"id": id, "title": title, "text": body, "target": target, "read": !unread, "time": ruDate(created)})
	}
	ok(c, list)
}

func (s *Server) readNotifications(c *gin.Context) {
	actor, _ := actorFrom(c)
	_, _ = s.db.Exec(c.Request.Context(), `UPDATE notifications SET read_at = NOW() WHERE user_id = $1 AND read_at IS NULL`, actor.ID)
	ok(c, gin.H{"ok": true})
}

func (s *Server) dashboard(c *gin.Context) {
	var published, reviewing, users, waiting int
	err := s.db.QueryRow(c.Request.Context(), `
		SELECT
			COUNT(*) FILTER (WHERE status = 'Опубликована'),
			COUNT(*) FILTER (WHERE status IN ('На рецензировании', 'На рассмотрении', 'Повторно отправлена', 'Отправлена')),
			(SELECT COUNT(*) FROM users),
			COUNT(*) FILTER (WHERE status IN ('Отправлена', 'На рассмотрении') AND NOT EXISTS (SELECT 1 FROM reviews r WHERE r.article_id = articles.id AND r.reviewer_id IS NOT NULL))
		FROM articles`).Scan(&published, &reviewing, &users, &waiting)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось собрать статистику")
		return
	}
	ok(c, gin.H{"published": published, "reviewing": reviewing, "users": users, "waiting": waiting})
}

func (s *Server) adminUsers(c *gin.Context) {
	rows, err := s.db.Query(c.Request.Context(), `
		SELECT u.id, u.full_name, u.email, r.name, r.code, u.blocked,
		       (SELECT COUNT(*) FROM article_authors aa WHERE aa.user_id = u.id),
		       (SELECT COUNT(*) FROM reviews rv WHERE rv.reviewer_id = u.id)
		FROM users u JOIN roles r ON r.id = u.role_id
		ORDER BY u.full_name`)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось получить пользователей")
		return
	}
	defer rows.Close()
	list := []gin.H{}
	for rows.Next() {
		var id int64
		var name, email, role, code string
		var blocked bool
		var articles, reviews int
		if err := rows.Scan(&id, &name, &email, &role, &code, &blocked, &articles, &reviews); err != nil {
			fail(c, http.StatusInternalServerError, "Не удалось получить пользователей")
			return
		}
		activity := fmtActivity(articles, "статья", "статьи", "статей")
		if code == "reviewer" {
			activity = fmtActivity(reviews, "рецензия", "рецензии", "рецензий")
		}
		list = append(list, gin.H{"id": id, "name": name, "email": email, "role": role, "blocked": blocked, "activity": activity})
	}
	ok(c, list)
}

func fmtActivity(n int, one, few, many string) string {
	return strconv.Itoa(n) + " " + plural(n, one, few, many)
}

func (s *Server) adminCreateUser(c *gin.Context) {
	var body struct {
		Name     string `json:"name"`
		Email    string `json:"email"`
		Role     string `json:"role"`
		Password string `json:"password"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		fail(c, http.StatusBadRequest, "Некорректный запрос")
		return
	}
	body.Email = strings.ToLower(strings.TrimSpace(body.Email))
	body.Name = strings.TrimSpace(body.Name)
	if _, err := mail.ParseAddress(body.Email); err != nil || body.Name == "" {
		fail(c, http.StatusBadRequest, "Укажите имя и корректную почту")
		return
	}
	code := roleCode(body.Role)
	if code == "" {
		fail(c, http.StatusBadRequest, "Неизвестная роль")
		return
	}
	if body.Password == "" {
		body.Password = s.cfg.SeedPassword
	}
	if len([]rune(body.Password)) < 8 {
		fail(c, http.StatusBadRequest, "Пароль должен быть не короче 8 символов")
		return
	}
	hash, err := auth.HashPassword(body.Password)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось создать пользователя")
		return
	}
	var id int64
	err = s.db.QueryRow(c.Request.Context(), `
		INSERT INTO users (email, password_hash, full_name, short_name, role_id)
		VALUES ($1,$2,$3,$3,(SELECT id FROM roles WHERE code = $4)) RETURNING id`,
		body.Email, hash, body.Name, code).Scan(&id)
	if err != nil {
		fail(c, http.StatusConflict, "Пользователь с такой почтой уже есть")
		return
	}
	_, _ = s.db.Exec(c.Request.Context(), `INSERT INTO author_profiles (user_id, initials) VALUES ($1,$2)`, id, initialsOf(body.Name))
	s.audit(c, "user.create", "user", strconv.FormatInt(id, 10), body.Email)
	ok(c, gin.H{"id": id})
}

func (s *Server) adminRole(c *gin.Context) {
	id, found := pathID(c)
	if !found {
		return
	}
	actor, _ := actorFrom(c)
	if actor.ID == id {
		fail(c, http.StatusForbidden, "Нельзя изменить собственную роль")
		return
	}
	var body struct {
		Role string `json:"role"`
	}
	if err := c.ShouldBindJSON(&body); err != nil || roleCode(body.Role) == "" {
		fail(c, http.StatusBadRequest, "Неизвестная роль")
		return
	}
	tag, err := s.db.Exec(c.Request.Context(), `UPDATE users SET role_id = (SELECT id FROM roles WHERE code = $1) WHERE id = $2`, roleCode(body.Role), id)
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Пользователь не найден")
		return
	}
	s.audit(c, "user.role", "user", strconv.FormatInt(id, 10), body.Role)
	ok(c, gin.H{"id": id, "role": body.Role})
}

func (s *Server) adminBlock(c *gin.Context) {
	id, found := pathID(c)
	if !found {
		return
	}
	actor, _ := actorFrom(c)
	if actor.ID == id {
		fail(c, http.StatusForbidden, "Нельзя заблокировать собственный аккаунт")
		return
	}
	var body struct {
		Blocked bool `json:"blocked"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		fail(c, http.StatusBadRequest, "Некорректный запрос")
		return
	}
	tag, err := s.db.Exec(c.Request.Context(), `UPDATE users SET blocked = $1 WHERE id = $2`, body.Blocked, id)
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Пользователь не найден")
		return
	}
	if body.Blocked {
		_, _ = s.db.Exec(c.Request.Context(), `DELETE FROM refresh_tokens WHERE user_id = $1`, id)
	}
	s.audit(c, "user.status", "user", strconv.FormatInt(id, 10), strconv.FormatBool(body.Blocked))
	ok(c, gin.H{"id": id, "blocked": body.Blocked})
}

func roleCode(name string) string {
	switch name {
	case "Автор", "author":
		return "author"
	case "Рецензент", "reviewer":
		return "reviewer"
	case "Администратор", "admin":
		return "admin"
	default:
		return ""
	}
}

func (s *Server) adminArticles(c *gin.Context) {
	rows, err := s.db.Query(c.Request.Context(), `SELECT `+articleSelect()+` FROM articles a JOIN categories c ON c.id = a.category_id ORDER BY a.created_at DESC`)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось получить статьи")
		return
	}
	defer rows.Close()
	list := []articleDTO{}
	for rows.Next() {
		item, err := scanArticle(rows, false)
		if err != nil {
			fail(c, http.StatusInternalServerError, "Не удалось получить статьи")
			return
		}
		list = append(list, item)
	}
	ok(c, list)
}

func (s *Server) adminUpdateArticle(c *gin.Context) {
	id, found := pathID(c)
	if !found {
		return
	}
	var body struct {
		Title    string `json:"title"`
		Category string `json:"category"`
		Status   string `json:"status"`
		Comment  string `json:"comment"`
	}
	if err := c.ShouldBindJSON(&body); err != nil || !status.Known(body.Status) {
		fail(c, http.StatusBadRequest, "Укажите корректный статус")
		return
	}
	var current string
	var owner int64
	if err := s.db.QueryRow(c.Request.Context(), `SELECT status, created_by FROM articles WHERE id = $1`, id).Scan(&current, &owner); err != nil {
		fail(c, http.StatusNotFound, "Статья не найдена")
		return
	}
	if strings.TrimSpace(body.Title) != "" {
		_, _ = s.db.Exec(c.Request.Context(), `UPDATE articles SET title = $1 WHERE id = $2`, strings.TrimSpace(body.Title), id)
	}
	if body.Category != "" {
		_, _ = s.db.Exec(c.Request.Context(), `UPDATE articles SET category_id = (SELECT id FROM categories WHERE name = $1) WHERE id = $2 AND EXISTS (SELECT 1 FROM categories WHERE name = $1)`, body.Category, id)
	}
	actor, _ := actorFrom(c)
	if err := s.changeStatus(c, id, current, body.Status, actor.ID, body.Comment); err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось обновить статью")
		return
	}
	if body.Status == status.Published {
		_, _ = s.db.Exec(c.Request.Context(), `
			UPDATE articles SET doi = CASE WHEN doi = '' THEN '10.48291/sigma.' || to_char(NOW(), 'YYYY') || '.' || id::text ELSE doi END
			WHERE id = $1`, id)
	}
	_, _ = s.db.Exec(c.Request.Context(), `INSERT INTO notifications (user_id, title, body, target) VALUES ($1,$2,$3,'reviews')`, owner, "Статус рукописи изменён", body.Status)
	s.audit(c, "article.status", "article", strconv.FormatInt(id, 10), current+" -> "+body.Status)
	ok(c, gin.H{"id": id, "status": body.Status})
}

func (s *Server) adminDeleteArticle(c *gin.Context) {
	id, found := pathID(c)
	if !found {
		return
	}
	tag, err := s.db.Exec(c.Request.Context(), `DELETE FROM articles WHERE id = $1`, id)
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Статья не найдена")
		return
	}
	s.audit(c, "article.delete", "article", strconv.FormatInt(id, 10), "")
	ok(c, gin.H{"id": id})
}

func (s *Server) assignReview(c *gin.Context) {
	id, found := pathID(c)
	if !found {
		return
	}
	var body struct {
		ReviewerID int64  `json:"reviewerId"`
		Deadline   string `json:"deadline"`
		Decision   string `json:"decision"`
	}
	if err := c.ShouldBindJSON(&body); err != nil || body.ReviewerID == 0 {
		fail(c, http.StatusBadRequest, "Выберите рецензента")
		return
	}
	var role string
	if err := s.db.QueryRow(c.Request.Context(), `SELECT r.code FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = $1 AND NOT u.blocked`, body.ReviewerID).Scan(&role); err != nil || (role != "reviewer" && role != "admin") {
		fail(c, http.StatusBadRequest, "Назначить можно только рецензента")
		return
	}
	if body.Deadline == "" {
		body.Deadline = time.Now().AddDate(0, 0, 21).Format("2006-01-02")
	}
	var reviewID int64
	err := s.db.QueryRow(c.Request.Context(), `
		SELECT id FROM reviews
		WHERE article_id = $1 AND (draft OR decision = 'Ожидается')
		ORDER BY id DESC LIMIT 1`, id).Scan(&reviewID)
	if err == nil {
		_, err = s.db.Exec(c.Request.Context(), `
			UPDATE reviews
			SET reviewer_id = $1, deadline = $2::date, decision = 'Ожидается', draft = TRUE, updated_at = NOW()
			WHERE id = $3`, body.ReviewerID, body.Deadline, reviewID)
	} else {
		err = s.db.QueryRow(c.Request.Context(), `
			INSERT INTO reviews (article_id, reviewer_id, deadline, decision, draft)
			VALUES ($1, $2, $3::date, 'Ожидается', TRUE)
			RETURNING id`, id, body.ReviewerID, body.Deadline).Scan(&reviewID)
	}
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось назначить рецензента")
		return
	}
	var current string
	_ = s.db.QueryRow(c.Request.Context(), `SELECT status FROM articles WHERE id = $1`, id).Scan(&current)
	actor, _ := actorFrom(c)
	if current == status.Submitted || current == status.InQueue || current == status.Resubmitted {
		_ = s.changeStatus(c, id, current, status.Reviewing, actor.ID, "Назначен рецензент")
	}
	_, _ = s.db.Exec(c.Request.Context(), `INSERT INTO notifications (user_id, title, body, target) VALUES ($1,'Новая рукопись','Вам назначена рукопись на рецензирование.','reviews')`, body.ReviewerID)
	s.audit(c, "review.assign", "article", strconv.FormatInt(id, 10), strconv.FormatInt(body.ReviewerID, 10))
	ok(c, gin.H{"id": reviewID})
}

func (s *Server) deleteReview(c *gin.Context) {
	id, found := pathID(c)
	if !found {
		return
	}
	var articleID int64
	var decision string
	var draft bool
	err := s.db.QueryRow(c.Request.Context(), `SELECT article_id, decision, draft FROM reviews WHERE id = $1`, id).Scan(&articleID, &decision, &draft)
	if err != nil {
		fail(c, http.StatusNotFound, "Назначение не найдено")
		return
	}
	if !draft && decision != "Ожидается" {
		fail(c, http.StatusConflict, "Рецензент уже отправил решение")
		return
	}
	if _, err := s.db.Exec(c.Request.Context(), `DELETE FROM reviews WHERE id = $1`, id); err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось отозвать назначение")
		return
	}
	var left int
	_ = s.db.QueryRow(c.Request.Context(), `SELECT COUNT(*) FROM reviews WHERE article_id = $1`, articleID).Scan(&left)
	if left == 0 {
		var current string
		_ = s.db.QueryRow(c.Request.Context(), `SELECT status FROM articles WHERE id = $1`, articleID).Scan(&current)
		if current == status.Reviewing {
			actor, _ := actorFrom(c)
			_ = s.changeStatus(c, articleID, current, status.Submitted, actor.ID, "Назначение рецензента отозвано")
		}
	}
	s.audit(c, "review.delete", "review", strconv.FormatInt(id, 10), "")
	ok(c, gin.H{"id": id})
}

func (s *Server) auditList(c *gin.Context) {
	rows, err := s.db.Query(c.Request.Context(), `
		SELECT l.created_at, l.action, l.entity, l.entity_id, l.details, COALESCE(u.full_name, 'система')
		FROM audit_logs l LEFT JOIN users u ON u.id = l.actor_id
		ORDER BY l.created_at DESC LIMIT 50`)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось получить журнал")
		return
	}
	defer rows.Close()
	list := []gin.H{}
	for rows.Next() {
		var when time.Time
		var action, entity, entityID, details, actor string
		if err := rows.Scan(&when, &action, &entity, &entityID, &details, &actor); err != nil {
			fail(c, http.StatusInternalServerError, "Не удалось получить журнал")
			return
		}
		list = append(list, gin.H{"time": when.Format("02.01.2006 15:04"), "action": action, "entity": entity, "entityId": entityID, "details": details, "actor": actor})
	}
	ok(c, list)
}

func (s *Server) adminAddCategory(c *gin.Context) {
	var body struct {
		Name string `json:"name"`
	}
	if err := c.ShouldBindJSON(&body); err != nil || strings.TrimSpace(body.Name) == "" {
		fail(c, http.StatusBadRequest, "Укажите название направления")
		return
	}
	name := strings.TrimSpace(body.Name)
	var id int
	err := s.db.QueryRow(c.Request.Context(), `
		INSERT INTO categories (code, name)
		VALUES ((SELECT lpad((COALESCE(MAX(id), 0) + 1)::text, 2, '0') FROM categories), $1)
		RETURNING id`, name).Scan(&id)
	if err != nil {
		fail(c, http.StatusConflict, "Такое направление уже есть")
		return
	}
	s.audit(c, "category.create", "category", strconv.Itoa(id), name)
	ok(c, gin.H{"id": id, "name": name})
}

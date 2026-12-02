package httpapi

import (
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/sigma/portal/internal/status"
)

func (s *Server) toggleBookmark(c *gin.Context) {
	id, found := pathID(c)
	if !found {
		return
	}
	actor, _ := actorFrom(c)
	var articleStatus string
	if err := s.db.QueryRow(c.Request.Context(), `SELECT status FROM articles WHERE id = $1`, id).Scan(&articleStatus); err != nil || articleStatus != status.Published {
		fail(c, http.StatusNotFound, "Публикация не найдена")
		return
	}
	tag, err := s.db.Exec(c.Request.Context(), `DELETE FROM bookmarks WHERE user_id = $1 AND article_id = $2`, actor.ID, id)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось обновить закладку")
		return
	}
	saved := false
	if tag.RowsAffected() == 0 {
		if _, err := s.db.Exec(c.Request.Context(), `INSERT INTO bookmarks (user_id, article_id) VALUES ($1, $2)`, actor.ID, id); err != nil {
			fail(c, http.StatusInternalServerError, "Не удалось сохранить закладку")
			return
		}
		saved = true
	}
	ok(c, gin.H{"saved": saved})
}

func (s *Server) listBookmarks(c *gin.Context) {
	actor, _ := actorFrom(c)
	rows, err := s.db.Query(c.Request.Context(), `
		SELECT `+articleSelect()+`
		FROM bookmarks b
		JOIN articles a ON a.id = b.article_id
		JOIN categories c ON c.id = a.category_id
		WHERE b.user_id = $1
		ORDER BY b.created_at DESC`, actor.ID)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось получить закладки")
		return
	}
	defer rows.Close()
	list := []articleDTO{}
	for rows.Next() {
		item, scanErr := scanArticle(rows, false)
		if scanErr != nil {
			fail(c, http.StatusInternalServerError, "Не удалось получить закладки")
			return
		}
		list = append(list, item)
	}
	ok(c, list)
}

func (s *Server) contact(c *gin.Context) {
	var body struct {
		Name    string `json:"name"`
		Email   string `json:"email"`
		Topic   string `json:"topic"`
		Message string `json:"message"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		fail(c, http.StatusBadRequest, "Некорректный запрос")
		return
	}
	body.Name = strings.TrimSpace(body.Name)
	body.Email = strings.TrimSpace(body.Email)
	body.Message = strings.TrimSpace(body.Message)
	if len([]rune(body.Name)) < 2 || !strings.Contains(body.Email, "@") || len([]rune(body.Message)) < 20 {
		fail(c, http.StatusBadRequest, "Проверьте имя, почту и текст сообщения")
		return
	}
	if body.Topic == "" {
		body.Topic = "Сообщение редакции"
	}
	if _, err := s.db.Exec(c.Request.Context(), `
		INSERT INTO contact_messages (name, email, topic, message) VALUES ($1,$2,$3,$4)`,
		body.Name, body.Email, body.Topic, body.Message); err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось отправить сообщение")
		return
	}
	ok(c, gin.H{"ok": true})
}

func (s *Server) adminFiles(c *gin.Context) {
	rows, err := s.db.Query(c.Request.Context(), `
		SELECT a.id, a.file_name, a.file_path, a.updated_at, u.full_name
		FROM articles a
		JOIN users u ON u.id = a.created_by
		WHERE a.file_name <> ''
		ORDER BY a.updated_at DESC`)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось получить файлы")
		return
	}
	defer rows.Close()
	list := []gin.H{}
	for rows.Next() {
		var id int64
		var name, stored, owner string
		var when time.Time
		if err := rows.Scan(&id, &name, &stored, &when, &owner); err != nil {
			fail(c, http.StatusInternalServerError, "Не удалось получить файлы")
			return
		}
		list = append(list, gin.H{
			"id": id, "name": name, "owner": owner, "size": fileSize(filepath.Join(s.cfg.UploadDir, filepath.Base(stored))), "uploaded": ruDate(when),
		})
	}
	ok(c, list)
}

func (s *Server) adminDeleteFile(c *gin.Context) {
	id, found := pathID(c)
	if !found {
		return
	}
	var stored string
	if err := s.db.QueryRow(c.Request.Context(), `SELECT file_path FROM articles WHERE id = $1`, id).Scan(&stored); err != nil {
		fail(c, http.StatusNotFound, "Файл не найден")
		return
	}
	if stored != "" {
		_ = os.Remove(filepath.Join(s.cfg.UploadDir, filepath.Base(stored)))
	}
	_, _ = s.db.Exec(c.Request.Context(), `UPDATE articles SET file_name = '', file_path = '', updated_at = NOW() WHERE id = $1`, id)
	s.audit(c, "file.delete", "article", strconv.FormatInt(id, 10), stored)
	ok(c, gin.H{"id": id})
}

func fileSize(path string) string {
	info, err := os.Stat(path)
	if err != nil {
		return "—"
	}
	n := info.Size()
	switch {
	case n >= 1024*1024:
		return strconv.FormatInt(n/1024/1024, 10) + " МБ"
	case n >= 1024:
		return strconv.FormatInt(n/1024, 10) + " КБ"
	default:
		return strconv.FormatInt(n, 10) + " Б"
	}
}

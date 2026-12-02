package httpapi

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

const eventSelect = `
	e.id, e.title, e.description, e.event_date, e.image_url, e.source_url, c.name,
	COALESCE((
		SELECT json_agg(json_build_object('name', s.full_name, 'biography', s.biography) ORDER BY s.full_name)
		FROM event_scientists es
		JOIN scientists s ON s.id = es.scientist_id
		WHERE es.event_id = e.id
	), '[]'::json)`

func (s *Server) timeCategories(c *gin.Context) {
	rows, err := s.db.Query(c.Request.Context(), `
		SELECT c.slug, c.name, COUNT(e.id)
		FROM science_categories c
		LEFT JOIN science_events e ON e.category_id = c.id
		GROUP BY c.id
		ORDER BY c.name`)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось получить категории")
		return
	}
	defer rows.Close()
	list := []gin.H{}
	for rows.Next() {
		var slug, name string
		var count int
		if err := rows.Scan(&slug, &name, &count); err != nil {
			fail(c, http.StatusInternalServerError, "Не удалось получить категории")
			return
		}
		list = append(list, gin.H{"slug": slug, "name": name, "count": count})
	}
	ok(c, list)
}

func (s *Server) timeRandom(c *gin.Context) {
	category := strings.TrimSpace(c.Query("category"))
	row := s.db.QueryRow(c.Request.Context(), `
		SELECT `+eventSelect+`
		FROM science_events e
		JOIN science_categories c ON c.id = e.category_id
		WHERE ($1 = '' OR c.name = $1 OR c.slug = $1)
		ORDER BY RANDOM()
		LIMIT 1`, category)
	item, err := scanEvent(row, true)
	if err != nil {
		fail(c, http.StatusNotFound, "В этой категории пока нет событий")
		return
	}
	ok(c, item)
}

func (s *Server) timeByDate(c *gin.Context) {
	raw := strings.TrimSpace(c.Query("date"))
	when, err := time.Parse("2006-01-02", raw)
	if err != nil {
		fail(c, http.StatusBadRequest, "Укажите дату в формате ГГГГ-ММ-ДД")
		return
	}
	rows, err := s.db.Query(c.Request.Context(), `
		SELECT `+eventSelect+`
		FROM science_events e
		JOIN science_categories c ON c.id = e.category_id
		WHERE e.event_date = $1
		ORDER BY e.title`, when)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось найти события")
		return
	}
	list, err := collectEvents(rows, true)
	rows.Close()
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось найти события")
		return
	}
	exact := true
	if len(list) == 0 {
		exact = false
		row := s.db.QueryRow(c.Request.Context(), `
			SELECT `+eventSelect+`
			FROM science_events e
			JOIN science_categories c ON c.id = e.category_id
			ORDER BY ABS(e.event_date - $1::date), e.event_date
			LIMIT 1`, when)
		item, scanErr := scanEvent(row, false)
		if scanErr != nil {
			fail(c, http.StatusNotFound, "В базе ещё нет событий")
			return
		}
		list = []gin.H{item}
	}
	ok(c, gin.H{"items": list, "exact": exact, "requested": raw})
}

func (s *Server) timeTimeline(c *gin.Context) {
	year, err := strconv.Atoi(c.Query("year"))
	if err != nil || year < 1 || year > 2100 {
		fail(c, http.StatusBadRequest, "Укажите год")
		return
	}
	rows, err := s.db.Query(c.Request.Context(), `
		SELECT `+eventSelect+`
		FROM science_events e
		JOIN science_categories c ON c.id = e.category_id
		WHERE EXTRACT(YEAR FROM e.event_date) = $1
		ORDER BY e.event_date, e.title`, year)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось собрать ленту")
		return
	}
	defer rows.Close()
	list, err := collectEvents(rows, true)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось собрать ленту")
		return
	}
	ok(c, gin.H{"year": year, "items": list})
}

func (s *Server) timeFavorites(c *gin.Context) {
	actor, _ := actorFrom(c)
	rows, err := s.db.Query(c.Request.Context(), `
		SELECT `+eventSelect+`
		FROM event_favorites f
		JOIN science_events e ON e.id = f.event_id
		JOIN science_categories c ON c.id = e.category_id
		WHERE f.user_id = $1
		ORDER BY f.created_at DESC`, actor.ID)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось получить коллекцию")
		return
	}
	defer rows.Close()
	list, err := collectEvents(rows, true)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось получить коллекцию")
		return
	}
	ok(c, list)
}

func (s *Server) toggleTimeFavorite(c *gin.Context) {
	actor, _ := actorFrom(c)
	var body struct {
		ID int64 `json:"id"`
	}
	if err := c.ShouldBindJSON(&body); err != nil || body.ID == 0 {
		fail(c, http.StatusBadRequest, "Укажите событие")
		return
	}
	tag, err := s.db.Exec(c.Request.Context(), `DELETE FROM event_favorites WHERE user_id = $1 AND event_id = $2`, actor.ID, body.ID)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось обновить коллекцию")
		return
	}
	saved := false
	if tag.RowsAffected() == 0 {
		result, err := s.db.Exec(c.Request.Context(), `INSERT INTO event_favorites (user_id, event_id) SELECT $1, id FROM science_events WHERE id = $2`, actor.ID, body.ID)
		if err != nil || result.RowsAffected() == 0 {
			fail(c, http.StatusNotFound, "Событие не найдено")
			return
		}
		saved = true
	}
	ok(c, gin.H{"saved": saved})
}

type rowScanner interface {
	Scan(dest ...any) error
}

func scanEvent(row rowScanner, exact bool) (gin.H, error) {
	var id int64
	var title, description, image, source, category string
	var people []byte
	var when time.Time
	if err := row.Scan(&id, &title, &description, &when, &image, &source, &category, &people); err != nil {
		return nil, err
	}
	var scientists []gin.H
	if err := json.Unmarshal(people, &scientists); err != nil || scientists == nil {
		scientists = []gin.H{}
	}
	return gin.H{
		"id": id, "title": title, "description": description,
		"date": ruDate(when), "iso": when.Format("2006-01-02"),
		"category": category, "scientists": scientists,
		"imageUrl": image, "sourceUrl": source, "exact": exact,
	}, nil
}

func collectEvents(rows interface {
	Next() bool
	Scan(dest ...any) error
}, exact bool) ([]gin.H, error) {
	list := []gin.H{}
	for rows.Next() {
		item, err := scanEvent(rows, exact)
		if err != nil {
			return nil, err
		}
		list = append(list, item)
	}
	return list, nil
}

package httpapi

import (
	"net/http"
	"net/mail"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/sigma/portal/internal/auth"
)

type credentials struct {
	Email    string `json:"email"`
	Password string `json:"password"`
	FullName string `json:"fullName"`
}

func (s *Server) register(c *gin.Context) {
	var body credentials
	if err := c.ShouldBindJSON(&body); err != nil {
		fail(c, http.StatusBadRequest, "Некорректный запрос")
		return
	}
	body.Email = strings.ToLower(strings.TrimSpace(body.Email))
	body.FullName = strings.TrimSpace(body.FullName)
	if _, err := mail.ParseAddress(body.Email); err != nil || body.FullName == "" || len([]rune(body.Password)) < 8 {
		fail(c, http.StatusBadRequest, "Укажите имя, корректную почту и пароль не короче 8 символов")
		return
	}
	hash, err := auth.HashPassword(body.Password)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось сохранить пароль")
		return
	}
	var id int64
	err = s.db.QueryRow(c.Request.Context(), `
		INSERT INTO users (email, password_hash, full_name, short_name, role_id)
		VALUES ($1, $2, $3, $3, (SELECT id FROM roles WHERE code = 'author'))
		RETURNING id`, body.Email, hash, body.FullName).Scan(&id)
	if err != nil {
		fail(c, http.StatusConflict, "Пользователь с такой почтой уже зарегистрирован")
		return
	}
	initials := initialsOf(body.FullName)
	_, _ = s.db.Exec(c.Request.Context(), `
		INSERT INTO author_profiles (user_id, initials) VALUES ($1, $2)`, id, initials)
	s.issueSession(c, id, "author")
}

func (s *Server) login(c *gin.Context) {
	var body credentials
	if err := c.ShouldBindJSON(&body); err != nil {
		fail(c, http.StatusBadRequest, "Некорректный запрос")
		return
	}
	email := strings.ToLower(strings.TrimSpace(body.Email))
	var id int64
	var hash, role string
	var blocked bool
	err := s.db.QueryRow(c.Request.Context(), `
		SELECT u.id, u.password_hash, u.blocked, r.code
		FROM users u JOIN roles r ON r.id = u.role_id
		WHERE u.email = $1`, email).Scan(&id, &hash, &blocked, &role)
	if err != nil || !auth.CheckPassword(hash, body.Password) {
		fail(c, http.StatusUnauthorized, "Неверная почта или пароль")
		return
	}
	if blocked {
		fail(c, http.StatusForbidden, "Учётная запись заблокирована")
		return
	}
	c.Set("actor", Actor{ID: id, Role: role, Email: email})
	s.audit(c, "login", "user", strconv.FormatInt(id, 10), email)
	s.issueSession(c, id, role)
}

func (s *Server) issueSession(c *gin.Context, id int64, role string) {
	access, err := auth.SignAccess(s.cfg.JWTSecret, id, role, s.cfg.AccessTTL)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось создать сессию")
		return
	}
	plain, hash, err := auth.NewRefresh()
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось создать сессию")
		return
	}
	if _, err := s.db.Exec(c.Request.Context(), `
		INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
		id, hash, time.Now().Add(s.cfg.RefreshTTL)); err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось создать сессию")
		return
	}
	s.setRefreshCookie(c, plain)
	user, err := s.userPayload(c, id)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось прочитать профиль")
		return
	}
	ok(c, gin.H{"accessToken": access, "user": user})
}

func (s *Server) refresh(c *gin.Context) {
	cookie, err := c.Cookie("sigma_refresh")
	if err != nil || cookie == "" {
		fail(c, http.StatusUnauthorized, "Сессия истекла")
		return
	}
	var userID int64
	var role string
	var tokenID int64
	err = s.db.QueryRow(c.Request.Context(), `
		SELECT t.id, u.id, r.code
		FROM refresh_tokens t
		JOIN users u ON u.id = t.user_id
		JOIN roles r ON r.id = u.role_id
		WHERE t.token_hash = $1 AND t.expires_at > NOW() AND NOT u.blocked`, auth.HashToken(cookie)).Scan(&tokenID, &userID, &role)
	if err != nil {
		fail(c, http.StatusUnauthorized, "Сессия истекла")
		return
	}
	_, _ = s.db.Exec(c.Request.Context(), `DELETE FROM refresh_tokens WHERE id = $1`, tokenID)
	access, err := auth.SignAccess(s.cfg.JWTSecret, userID, role, s.cfg.AccessTTL)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось обновить сессию")
		return
	}
	plain, hash, err := auth.NewRefresh()
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось обновить сессию")
		return
	}
	_, _ = s.db.Exec(c.Request.Context(), `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1,$2,$3)`, userID, hash, time.Now().Add(s.cfg.RefreshTTL))
	s.setRefreshCookie(c, plain)
	ok(c, gin.H{"accessToken": access})
}

func (s *Server) logout(c *gin.Context) {
	if cookie, err := c.Cookie("sigma_refresh"); err == nil && cookie != "" {
		_, _ = s.db.Exec(c.Request.Context(), `DELETE FROM refresh_tokens WHERE token_hash = $1`, auth.HashToken(cookie))
	}
	c.SetCookie("sigma_refresh", "", -1, "/api/auth", "", false, true)
	ok(c, gin.H{"ok": true})
}

func (s *Server) setRefreshCookie(c *gin.Context, value string) {
	c.SetSameSite(http.SameSiteLaxMode)
	c.SetCookie("sigma_refresh", value, int(s.cfg.RefreshTTL.Seconds()), "/api/auth", "", false, true)
}

func (s *Server) me(c *gin.Context) {
	actor, _ := actorFrom(c)
	user, err := s.userPayload(c, actor.ID)
	if err != nil {
		fail(c, http.StatusNotFound, "Пользователь не найден")
		return
	}
	ok(c, user)
}

func (s *Server) changePassword(c *gin.Context) {
	var body struct {
		Current string `json:"current"`
		Next    string `json:"next"`
	}
	if err := c.ShouldBindJSON(&body); err != nil || len([]rune(body.Next)) < 8 {
		fail(c, http.StatusBadRequest, "Новый пароль должен быть не короче 8 символов")
		return
	}
	actor, _ := actorFrom(c)
	var hash string
	if err := s.db.QueryRow(c.Request.Context(), `SELECT password_hash FROM users WHERE id = $1`, actor.ID).Scan(&hash); err != nil {
		fail(c, http.StatusNotFound, "Пользователь не найден")
		return
	}
	if !auth.CheckPassword(hash, body.Current) {
		fail(c, http.StatusUnauthorized, "Текущий пароль указан неверно")
		return
	}
	next, err := auth.HashPassword(body.Next)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось сохранить пароль")
		return
	}
	_, _ = s.db.Exec(c.Request.Context(), `UPDATE users SET password_hash = $1 WHERE id = $2`, next, actor.ID)
	_, _ = s.db.Exec(c.Request.Context(), `DELETE FROM refresh_tokens WHERE user_id = $1`, actor.ID)
	ok(c, gin.H{"ok": true})
}

func (s *Server) userPayload(c *gin.Context, id int64) (gin.H, error) {
	var email, full, short, role, initials, degree, position, org, city, field, bio, interests string
	err := s.db.QueryRow(c.Request.Context(), `
		SELECT u.email, u.full_name, u.short_name, r.name,
		       COALESCE(p.initials, ''), COALESCE(p.degree, ''), COALESCE(p.position, ''),
		       COALESCE(p.organization, ''), COALESCE(p.city, ''), COALESCE(p.field, ''),
		       COALESCE(p.bio, ''), COALESCE(p.interests, '')
		FROM users u
		JOIN roles r ON r.id = u.role_id
		LEFT JOIN author_profiles p ON p.user_id = u.id
		WHERE u.id = $1`, id).Scan(&email, &full, &short, &role, &initials, &degree, &position, &org, &city, &field, &bio, &interests)
	if err != nil {
		return nil, err
	}
	return gin.H{
		"id": id, "email": email, "fullName": full, "shortName": short, "role": role,
		"initials": initials, "degree": degree, "position": position, "organization": org,
		"city": city, "field": field, "bio": bio, "interests": splitList(interests),
	}, nil
}

func (s *Server) updateProfile(c *gin.Context) {
	var body struct {
		FullName     string   `json:"fullName"`
		Degree       string   `json:"degree"`
		Position     string   `json:"position"`
		Organization string   `json:"organization"`
		City         string   `json:"city"`
		Field        string   `json:"field"`
		Bio          string   `json:"bio"`
		Interests    []string `json:"interests"`
		Orcid        string   `json:"orcid"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		fail(c, http.StatusBadRequest, "Некорректный запрос")
		return
	}
	body.FullName = strings.TrimSpace(body.FullName)
	if body.FullName == "" {
		fail(c, http.StatusBadRequest, "Укажите имя")
		return
	}
	actor, _ := actorFrom(c)
	_, err := s.db.Exec(c.Request.Context(), `
		UPDATE users SET full_name = $1, short_name = $1 WHERE id = $2`, body.FullName, actor.ID)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось сохранить профиль")
		return
	}
	_, err = s.db.Exec(c.Request.Context(), `
		INSERT INTO author_profiles (user_id, initials, degree, position, organization, city, field, bio, interests, orcid)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
		ON CONFLICT (user_id) DO UPDATE SET
			initials = EXCLUDED.initials, degree = EXCLUDED.degree, position = EXCLUDED.position,
			organization = EXCLUDED.organization, city = EXCLUDED.city, field = EXCLUDED.field,
			bio = EXCLUDED.bio, interests = EXCLUDED.interests, orcid = EXCLUDED.orcid`,
		actor.ID, initialsOf(body.FullName), body.Degree, body.Position, body.Organization, body.City, body.Field, body.Bio, strings.Join(body.Interests, "|"), body.Orcid)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Не удалось сохранить профиль")
		return
	}
	user, _ := s.userPayload(c, actor.ID)
	ok(c, user)
}

func initialsOf(name string) string {
	parts := strings.Fields(name)
	if len(parts) == 0 {
		return "?"
	}
	out := ""
	for i, part := range parts {
		if i == 2 {
			break
		}
		runes := []rune(part)
		out += string(runes[0])
	}
	return strings.ToUpper(out)
}

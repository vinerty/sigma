package httpapi

import (
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/sigma/portal/internal/auth"
	"github.com/sigma/portal/internal/config"
)

type Server struct {
	cfg   config.Config
	db    *pgxpool.Pool
	limit *limiter
}

type Actor struct {
	ID      int64
	Role    string
	Email   string
	Blocked bool
}

func New(cfg config.Config, db *pgxpool.Pool) *Server {
	return &Server{cfg: cfg, db: db, limit: &limiter{hits: map[string][]time.Time{}}}
}

func (s *Server) Router() *gin.Engine {
	r := gin.New()
	r.Use(gin.Recovery(), s.secureHeaders, s.cors, s.optionalAuth)
	r.GET("/api/health", s.health)
	r.POST("/api/auth/register", s.limitAuth, s.register)
	r.POST("/api/auth/login", s.limitAuth, s.login)
	r.POST("/api/auth/refresh", s.refresh)
	r.POST("/api/auth/logout", s.logout)
	r.GET("/api/auth/me", s.requireAuth, s.me)
	r.PUT("/api/auth/password", s.requireAuth, s.changePassword)
	r.GET("/api/categories", s.categories)
	r.GET("/api/articles", s.listArticles)
	r.GET("/api/articles/:id", s.getArticle)
	r.GET("/api/articles/:id/file", s.download)
	r.POST("/api/articles", s.requireAuth, s.createArticle)
	r.PUT("/api/articles/:id", s.requireAuth, s.updateArticle)
	r.POST("/api/articles/:id/submit", s.requireAuth, s.submitArticle)
	r.POST("/api/articles/:id/file", s.requireAuth, s.upload)
	r.POST("/api/articles/:id/bookmark", s.requireAuth, s.toggleBookmark)
	r.GET("/api/bookmarks", s.requireAuth, s.listBookmarks)
	r.POST("/api/messages", s.contact)
	r.GET("/api/time-machine/random", s.timeRandom)
	r.GET("/api/time-machine/date", s.timeByDate)
	r.GET("/api/time-machine/timeline", s.timeTimeline)
	r.GET("/api/time-machine/categories", s.timeCategories)
	r.GET("/api/time-machine/favorites", s.requireAuth, s.timeFavorites)
	r.POST("/api/time-machine/favorites", s.requireAuth, s.toggleTimeFavorite)
	r.GET("/api/authors", s.listAuthors)
	r.GET("/api/authors/:id/articles", s.authorArticles)
	r.GET("/api/authors/:id", s.getAuthor)
	r.PUT("/api/authors/me", s.requireAuth, s.updateProfile)
	r.GET("/api/reviews", s.requireAuth, s.listReviews)
	r.PUT("/api/reviews/:id", s.requireAuth, s.updateReview)
	r.GET("/api/notifications", s.requireAuth, s.notifications)
	r.POST("/api/notifications/read", s.requireAuth, s.readNotifications)
	admin := r.Group("/api/admin", s.requireAuth, s.requireRole("admin"))
	admin.GET("/dashboard", s.dashboard)
	admin.GET("/users", s.adminUsers)
	admin.POST("/users", s.adminCreateUser)
	admin.PUT("/users/:id/role", s.adminRole)
	admin.PUT("/users/:id/status", s.adminBlock)
	admin.GET("/articles", s.adminArticles)
	admin.PUT("/articles/:id", s.adminUpdateArticle)
	admin.DELETE("/articles/:id", s.adminDeleteArticle)
	admin.POST("/articles/:id/reviews", s.assignReview)
	admin.DELETE("/reviews/:id", s.deleteReview)
	admin.GET("/audit", s.auditList)
	admin.GET("/files", s.adminFiles)
	admin.DELETE("/files/:id", s.adminDeleteFile)
	admin.POST("/categories", s.adminAddCategory)
	r.NoRoute(func(c *gin.Context) {
		fail(c, http.StatusNotFound, "Ресурс не найден")
	})
	return r
}

func (s *Server) health(c *gin.Context) {
	if err := s.db.Ping(c.Request.Context()); err != nil {
		fail(c, http.StatusInternalServerError, "База данных недоступна")
		return
	}
	ok(c, gin.H{"status": "ok"})
}

func ok(c *gin.Context, data any) {
	c.JSON(http.StatusOK, gin.H{"data": data})
}

func fail(c *gin.Context, code int, message string) {
	c.JSON(code, gin.H{"error": gin.H{"message": message}})
}

func (s *Server) secureHeaders(c *gin.Context) {
	c.Header("X-Content-Type-Options", "nosniff")
	c.Header("X-Frame-Options", "DENY")
	c.Header("Referrer-Policy", "no-referrer")
	c.Header("X-Permitted-Cross-Domain-Policies", "none")
	c.Next()
}

func (s *Server) cors(c *gin.Context) {
	origin := c.GetHeader("Origin")
	allowed := false
	for _, item := range strings.Split(s.cfg.CORSOrigin, ",") {
		if strings.TrimSpace(item) == origin && origin != "" {
			allowed = true
		}
	}
	if allowed {
		c.Header("Access-Control-Allow-Origin", origin)
		c.Header("Access-Control-Allow-Credentials", "true")
		c.Header("Access-Control-Allow-Headers", "Authorization, Content-Type")
		c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		c.Header("Vary", "Origin")
	}
	if c.Request.Method == http.MethodOptions {
		c.AbortWithStatus(http.StatusNoContent)
		return
	}
	c.Next()
}

func (s *Server) optionalAuth(c *gin.Context) {
	header := c.GetHeader("Authorization")
	if strings.HasPrefix(header, "Bearer ") {
		id, role, err := auth.ParseAccess(s.cfg.JWTSecret, strings.TrimPrefix(header, "Bearer "))
		if err == nil {
			actor, err := s.loadActor(c, id)
			if err == nil && actor.Role == role && !actor.Blocked {
				c.Set("actor", actor)
			}
		}
	}
	c.Next()
}

func (s *Server) requireAuth(c *gin.Context) {
	if _, ok := actorFrom(c); !ok {
		fail(c, http.StatusUnauthorized, "Требуется авторизация")
		c.Abort()
		return
	}
	c.Next()
}

func (s *Server) requireRole(role string) gin.HandlerFunc {
	return func(c *gin.Context) {
		actor, _ := actorFrom(c)
		if actor.Role != role {
			fail(c, http.StatusForbidden, "Недостаточно прав")
			c.Abort()
			return
		}
		c.Next()
	}
}

func actorFrom(c *gin.Context) (Actor, bool) {
	value, ok := c.Get("actor")
	if !ok {
		return Actor{}, false
	}
	actor, ok := value.(Actor)
	return actor, ok
}

func (s *Server) loadActor(c *gin.Context, id int64) (Actor, error) {
	var actor Actor
	err := s.db.QueryRow(c.Request.Context(), `
		SELECT u.id, u.email, u.blocked, r.code
		FROM users u JOIN roles r ON r.id = u.role_id
		WHERE u.id = $1`, id).Scan(&actor.ID, &actor.Email, &actor.Blocked, &actor.Role)
	return actor, err
}

func (s *Server) audit(c *gin.Context, action, entity, entityID, details string) {
	var actorID any
	if actor, ok := actorFrom(c); ok {
		actorID = actor.ID
	}
	_, _ = s.db.Exec(c.Request.Context(), `
		INSERT INTO audit_logs (actor_id, action, entity, entity_id, details)
		VALUES ($1, $2, $3, $4, $5)`, actorID, action, entity, entityID, details)
}

type limiter struct {
	mu   sync.Mutex
	hits map[string][]time.Time
}

func (l *limiter) allow(key string, max int, window time.Duration) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	now := time.Now()
	kept := l.hits[key][:0]
	for _, ts := range l.hits[key] {
		if now.Sub(ts) < window {
			kept = append(kept, ts)
		}
	}
	if len(kept) >= max {
		l.hits[key] = kept
		return false
	}
	l.hits[key] = append(kept, now)
	return true
}

func (s *Server) limitAuth(c *gin.Context) {
	if !s.limit.allow(c.ClientIP(), 10, time.Minute) {
		fail(c, http.StatusTooManyRequests, "Слишком много попыток. Повторите через минуту.")
		c.Abort()
		return
	}
	c.Next()
}

func likePattern(q string) string {
	q = strings.TrimSpace(q)
	q = strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`).Replace(q)
	return "%" + q + "%"
}

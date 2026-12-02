package config

import (
	"os"
	"strconv"
	"time"
)

type Config struct {
	DatabaseURL   string
	JWTSecret     string
	CORSOrigin    string
	UploadDir     string
	SeedPassword  string
	Addr          string
	AccessTTL     time.Duration
	RefreshTTL    time.Duration
	MaxUploadMB   int64
}

func Load() Config {
	return Config{
		DatabaseURL:  getenv("DATABASE_URL", "postgres://sigma:sigma-dev-only@localhost:5432/sigma?sslmode=disable"),
		JWTSecret:    getenv("JWT_SECRET", "sigma-dev-jwt-secret-change"),
		CORSOrigin:   getenv("CORS_ORIGIN", "http://localhost:5173"),
		UploadDir:    getenv("UPLOAD_DIR", "uploads"),
		SeedPassword: getenv("SEED_PASSWORD", "sigma-dev-only"),
		Addr:         getenv("ADDR", ":8080"),
		AccessTTL:    8 * time.Hour,
		RefreshTTL:   14 * 24 * time.Hour,
		MaxUploadMB:  int64(getenvInt("MAX_UPLOAD_MB", 30)),
	}
}

func getenv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func getenvInt(key string, fallback int) int {
	v := os.Getenv(key)
	if v == "" {
		return fallback
	}
	n, err := strconv.Atoi(v)
	if err != nil {
		return fallback
	}
	return n
}

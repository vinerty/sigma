package main

import (
	"context"
	"log"
	"os"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/sigma/portal/internal/config"
	"github.com/sigma/portal/internal/database"
	"github.com/sigma/portal/internal/httpapi"
	"github.com/sigma/portal/internal/seed"
)

func main() {
	cfg := config.Load()
	ctx := context.Background()
	pool, err := connectWithRetry(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatal(err)
	}
	defer pool.Close()
	migrations := os.Getenv("MIGRATIONS_DIR")
	if migrations == "" {
		migrations = "migrations"
	}
	if err := database.Migrate(ctx, pool, migrations); err != nil {
		log.Fatal(err)
	}
	if err := seed.Run(ctx, pool, cfg.SeedPassword, cfg.UploadDir); err != nil {
		log.Fatal(err)
	}
	if err := seed.Citations(ctx, pool); err != nil {
		log.Fatal(err)
	}
	if err := seed.ArticleSections(ctx, pool); err != nil {
		log.Fatal(err)
	}
	if err := seed.TimeMachine(ctx, pool); err != nil {
		log.Fatal(err)
	}
	gin.SetMode(gin.ReleaseMode)
	if err := httpapi.New(cfg, pool).Router().Run(cfg.Addr); err != nil {
		log.Fatal(err)
	}
}

func connectWithRetry(ctx context.Context, url string) (*pgxpool.Pool, error) {
	var last error
	for attempt := 1; attempt <= 30; attempt++ {
		pool, err := database.Connect(ctx, url)
		if err == nil {
			return pool, nil
		}
		last = err
		time.Sleep(time.Second)
	}
	return nil, last
}

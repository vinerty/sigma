# Фрагменты кода для рисунков в Word

Каждый блок — отдельный рисунок. В Word: скопировать код в редактор с подсветкой (или открыть файл в Cursor), сделать снимок окна и вставить рисунок на ширину поля. Подпись под рисунком — строка «Рисунок …». В тексте главы 4 уже есть ссылки на эти номера. Листингом на несколько страниц их не вставлять.

---

Рисунок 4.1 — Право автора менять статус рукописи (`backend/internal/status/status.go`)

```go
func AuthorMaySet(from, to string) bool {
	if to == Approved || to == Published || to == Rejected || to == Reviewing || to == InQueue {
		return false
	}
	switch from {
	case Draft:
		return to == Draft || to == Submitted
	case Revision:
		return to == Revision || to == Resubmitted
	default:
		return false
	}
}
```

---

Рисунок 4.2 — Расчёт индекса Хирша (`backend/internal/metrics/hindex.go`)

```go
func HIndex(counts []int) int {
	sorted := append([]int(nil), counts...)
	sort.Slice(sorted, func(i, j int) bool { return sorted[i] > sorted[j] })
	h := 0
	for i, count := range sorted {
		if count >= i+1 {
			h = i + 1
			continue
		}
		break
	}
	return h
}
```

---

Рисунок 4.3 — Хеш пароля и refresh-токена (`backend/internal/auth/auth.go`)

```go
func HashPassword(password string) (string, error) {
	sum, err := bcrypt.GenerateFromPassword([]byte(password), passwordCost)
	if err != nil {
		return "", err
	}
	return string(sum), nil
}

func NewRefresh() (plain, hash string, err error) {
	buf := make([]byte, 32)
	if _, err = rand.Read(buf); err != nil {
		return "", "", err
	}
	plain = hex.EncodeToString(buf)
	return plain, HashToken(plain), nil
}
```

---

Рисунок 4.4 — Проверка введения и методов при создании рукописи (`backend/internal/httpapi/articles.go`)

```go
if len([]rune(articleSection(body.Body, "intro"))) < 40 ||
	len([]rune(articleSection(body.Body, "methods"))) < 40 {
	fail(c, http.StatusBadRequest,
		"Опишите введение и материалы и методы (не менее 40 символов)")
	return
}
```

---

Рисунок 4.5 — Чтение раздела из текста рукописи (`backend/internal/httpapi/articles.go`)

```go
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
```

---

Рисунок 4.6 — Отправка рукописи только из разрешённого статуса (`backend/internal/httpapi/articles.go`)

```go
next := status.Submitted
if current == status.Revision {
	next = status.Resubmitted
}
if actor.Role != "admin" && !status.AuthorMaySet(current, next) {
	fail(c, http.StatusForbidden, "Сейчас рукопись нельзя отправить")
	return
}
```

---

Рисунок 4.7 — Решение рецензента не публикует статью (`backend/internal/httpapi/admin.go`)

```go
switch body.Decision {
case "Требуются исправления":
	next = status.Revision
case "Принять":
	if current == status.Reviewing || current == status.Resubmitted {
		next = status.InQueue
	}
case "Отклонить":
	notice = "Рецензент рекомендует отклонить рукопись. Решение за редакцией."
}
```

---

Рисунок 4.8 — Закрытая группа маршрутов администратора (`backend/internal/httpapi/server.go`)

```go
admin := r.Group("/api/admin", s.requireAuth, s.requireRole("admin"))
admin.GET("/users", s.adminUsers)
admin.PUT("/users/:id/role", s.adminRole)
admin.PUT("/articles/:id", s.adminUpdateArticle)
admin.POST("/articles/:id/reviews", s.assignReview)
admin.GET("/audit", s.auditList)
```

---

Рисунок 4.9 — Цитирования и Хирш считаются при чтении профиля (`backend/internal/httpapi/admin.go`)

```go
counts := make([]int, len(citationCounts))
for i, count := range citationCounts {
	counts[i] = int(count)
}
return gin.H{
	"citations": metrics.Sum(counts),
	"h":         metrics.HIndex(counts),
	"pubs":      pubs,
}
```

---

Рисунок 4.10 — Запрос клиента с обновлением сессии (`frontend/src/api.ts`)

```ts
const token = accessToken();
if (token) headers.set("Authorization", `Bearer ${token}`);
const response = await fetch(path, { ...options, headers, credentials: "include" });
if (response.status === 401 && retry && !path.endsWith("/auth/refresh")) {
	const refreshed = await fetch("/api/auth/refresh", { method: "POST", credentials: "include" });
	if (refreshed.ok) {
		const next = await parse<{ accessToken: string }>(refreshed);
		saveToken(next.accessToken);
		return request<T>(path, options, false);
	}
}
```

---

Рисунок 4.11 — Nginx отдаёт страницу и проксирует API (`frontend/nginx.conf`)

```nginx
location /api/ {
    proxy_pass http://backend:8080;
}
location / {
    try_files $uri $uri/ /index.html;
}
```

---

Рисунок 4.12 — Запрет самоцитирования (`backend/migrations/002_metrics.sql`)

```sql
CREATE TABLE IF NOT EXISTS citations (
    citing_article_id BIGINT NOT NULL REFERENCES articles (id) ON DELETE CASCADE,
    cited_article_id  BIGINT NOT NULL REFERENCES articles (id) ON DELETE CASCADE,
    PRIMARY KEY (citing_article_id, cited_article_id),
    CHECK (citing_article_id <> cited_article_id)
);
```

package seed

import (
	"context"
	"fmt"
	"os"
	"path/filepath"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/sigma/portal/internal/auth"
)

type person struct {
	email, full, short, role, initials, degree, position, org, city, field, bio, interests string
	citations, hIndex                                                                      int
}

func Run(ctx context.Context, pool *pgxpool.Pool, password, uploadDir string) error {
	var count int
	if err := pool.QueryRow(ctx, `SELECT COUNT(*) FROM users`).Scan(&count); err != nil {
		return err
	}
	if count > 0 {
		return nil
	}
	hash, err := auth.HashPassword(password)
	if err != nil {
		return err
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	for _, role := range [][2]string{{"guest", "Гость"}, {"author", "Автор"}, {"reviewer", "Рецензент"}, {"admin", "Администратор"}} {
		if _, err := tx.Exec(ctx, `INSERT INTO roles (code, name) VALUES ($1, $2)`, role[0], role[1]); err != nil {
			return err
		}
	}
	people := []person{
		{"admin@sigma-science.ru", "Алексей Миронов", "Алексей Миронов", "admin", "АМ", "", "Редактор портала", "Научный портал «Сигма»", "Москва", "", "Отвечает за модерацию публикаций и назначение рецензентов.", "", 0, 0},
		{"anna.kotova@sigma-science.ru", "Анна Сергеевна Котова", "Анна С. Котова", "author", "АК", "Кандидат биологических наук", "Научный сотрудник", "Институт экологии РАН", "Москва", "Биология и медицина", "Изучает влияние городской застройки и зелёной инфраструктуры на локальный климат и биоразнообразие мегаполисов.", "Экология города|Климатическая адаптация|ГИС-анализ", 327, 8},
		{"e.morozova@igras.ru", "Елена Викторовна Морозова", "Елена В. Морозова", "author", "ЕМ", "Доктор географических наук", "Ведущий научный сотрудник", "Институт географии РАН", "Москва", "Науки о Земле", "Изучает климатические изменения в Арктике и разрабатывает региональные модели прогнозирования на основе спутниковых и наземных наблюдений.", "Климатология|Морской лёд|Дистанционное зондирование", 412, 11},
		{"a.vorontsov@phystech.edu", "Алексей Игоревич Воронцов", "Алексей И. Воронцов", "author", "АВ", "Кандидат физико-математических наук", "Доцент кафедры прикладной математики", "МФТИ", "Долгопрудный", "Компьютерные науки", "Занимается вариационными квантовыми алгоритмами и их применением к комбинаторным задачам логистики.", "Квантовые вычисления|Оптимизация|Транспортные сети", 286, 9},
		{"m.li@itmo.ru", "Мария Константиновна Ли", "Мария К. Ли", "author", "МЛ", "Кандидат технических наук", "Научный сотрудник", "Университет ИТМО", "Санкт-Петербург", "Компьютерные науки", "Исследует графовые нейронные сети и методы прогнозирования нагрузки в транспортных системах.", "Машинное обучение|Графовые алгоритмы", 154, 6},
		{"t.safiullin@kpfu.ru", "Тимур Рустамович Сафиуллин", "Тимур Р. Сафиуллин", "author", "ТС", "Кандидат химических наук", "Старший научный сотрудник", "Казанский федеральный университет", "Казань", "Материаловедение", "Разрабатывает биоразлагаемые композиционные материалы на основе возобновляемого растительного сырья.", "Полимеры|Наноматериалы|Зелёная химия", 198, 7},
		{"d.orlova@archaeolog.ru", "Дарья Сергеевна Орлова", "Дарья С. Орлова", "author", "ДО", "Кандидат исторических наук", "Научный сотрудник", "Институт археологии РАН", "Москва", "Гуманитарные науки", "Применяет методы пространственного моделирования и георадарной съёмки для реконструкции средневековых городов.", "Цифровая археология|ГИС|Историческая урбанистика", 64, 4},
		{"m.sergeev@itmo.ru", "Михаил Сергеев", "Михаил Сергеев", "reviewer", "МС", "Кандидат технических наук", "Доцент", "Университет ИТМО", "Санкт-Петербург", "Компьютерные науки", "Рецензент портала по компьютерным наукам.", "Алгоритмы|Наукометрия", 80, 5},
		{"i.volkova@sechenov.ru", "Ирина Павловна Волкова", "Ирина П. Волкова", "reviewer", "ИВ", "Доктор медицинских наук", "Профессор кафедры нормальной физиологии", "Сеченовский университет", "Москва", "Биология и медицина", "Специалист в области нейрофизиологии сна. Входит в пул рецензентов портала.", "Нейрофизиология|Клинические исследования", 904, 17},
		{"p.nikitin@hse.ru", "Павел Андреевич Никитин", "Павел А. Никитин", "author", "ПН", "Кандидат социологических наук", "Доцент департамента социологии", "НИУ ВШЭ", "Москва", "Социальные науки", "Исследует доступность цифровых образовательных сервисов в малых городах.", "Цифровое неравенство|Социология образования", 141, 6},
	}
	ids := map[string]int64{}
	for _, p := range people {
		var id int64
		err := tx.QueryRow(ctx, `
			INSERT INTO users (email, password_hash, full_name, short_name, role_id)
			VALUES ($1, $2, $3, $4, (SELECT id FROM roles WHERE code = $5))
			RETURNING id`, p.email, hash, p.full, p.short, p.role).Scan(&id)
		if err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO author_profiles (user_id, initials, degree, position, organization, city, field, bio, interests, citations, h_index)
			VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
			id, p.initials, p.degree, p.position, p.org, p.city, p.field, p.bio, p.interests, p.citations, p.hIndex); err != nil {
			return err
		}
		ids[p.email] = id
	}
	categories := [][2]string{
		{"01", "Физика и астрономия"},
		{"02", "Биология и медицина"},
		{"03", "Компьютерные науки"},
		{"04", "Науки о Земле"},
		{"05", "Социальные науки"},
		{"06", "Гуманитарные науки"},
		{"07", "Материаловедение"},
	}
	cat := map[string]int64{}
	for _, c := range categories {
		var id int64
		if err := tx.QueryRow(ctx, `INSERT INTO categories (code, name) VALUES ($1, $2) RETURNING id`, c[0], c[1]).Scan(&id); err != nil {
			return err
		}
		cat[c[1]] = id
	}

	if err := os.MkdirAll(uploadDir, 0o755); err != nil {
		return err
	}
	fileName := "manuscript_0174.pdf"
	if err := os.WriteFile(filepath.Join(uploadDir, fileName), samplePDF(), 0o644); err != nil {
		return err
	}

	type paper struct {
		code, title, abstract, body, category, kind, status, doi string
		reads                                                     int
		published, submitted                                      string
		owner                                                     string
		authors                                                   []string
		keywords                                                  []string
		file                                                      string
	}
	body1 := "Арктический регион претерпевает наиболее быстрые климатические изменения на планете. За последние четыре десятилетия средняя температура здесь выросла почти в четыре раза быстрее среднемирового показателя. Существующие глобальные модели недостаточно точно описывают локальные процессы и сложные обратные связи.\n\nЦель настоящего исследования — разработать региональную систему прогнозирования, способную корректировать параметры модели по мере поступления новых наблюдений.\n\nВ исследовании использованы данные спутников Sentinel-1 и Sentinel-3 за 2010–2024 годы, наблюдения 34 метеостанций и массив океанографических измерений. Пространственное разрешение расчётной сетки составило 5 км."
	papers := []paper{
		{"SIGMA–2025–0174", "Адаптивные модели прогнозирования климатических изменений в Арктике", "Предложена модель, объединяющая спутниковые наблюдения и данные наземных станций для уточнения региональных климатических прогнозов.", body1, "Науки о Земле", "Исследовательская статья", "Опубликована", "10.48291/sigma.2025.05.014", 2841, "2025-05-18", "2025-04-02", "e.morozova@igras.ru", []string{"e.morozova@igras.ru"}, []string{"Арктика", "климатическое моделирование", "морской лёд", "машинное обучение", "спутниковые данные"}, fileName},
		{"SIGMA–2025–0168", "Квантовые алгоритмы оптимизации сложных транспортных систем", "Исследуется применимость вариационных квантовых алгоритмов к задачам маршрутизации в условиях динамически меняющейся нагрузки.", "Рассмотрены вариационные квантовые алгоритмы для задач маршрутизации.", "Компьютерные науки", "Исследовательская статья", "Опубликована", "10.48291/sigma.2025.05.011", 1927, "2025-05-12", "2025-03-20", "a.vorontsov@phystech.edu", []string{"a.vorontsov@phystech.edu", "m.li@itmo.ru"}, []string{"квантовые вычисления", "маршрутизация", "оптимизация"}, ""},
		{"SIGMA–2025–0161", "Биоразлагаемые полимеры на основе целлюлозных нанокристаллов", "Получены композиционные материалы с улучшенной прочностью и контролируемым периодом разложения в естественной среде.", "Описан синтез композитов на основе целлюлозных нанокристаллов.", "Материаловедение", "Исследовательская статья", "Опубликована", "10.48291/sigma.2025.05.008", 1405, "2025-05-07", "2025-03-11", "t.safiullin@kpfu.ru", []string{"t.safiullin@kpfu.ru"}, []string{"полимеры", "целлюлоза", "биоразложение"}, ""},
		{"SIGMA–2025–0154", "Цифровая археология: реконструкция древних городских ландшафтов", "Методика совмещает данные георадарной съёмки, архивные планы и пространственное моделирование исторических поселений.", "Предложена методика совмещения георадарных и архивных данных.", "Гуманитарные науки", "Исследовательская статья", "Опубликована", "10.48291/sigma.2025.04.021", 986, "2025-04-29", "2025-02-18", "d.orlova@archaeolog.ru", []string{"d.orlova@archaeolog.ru"}, []string{"археология", "ГИС", "георадар"}, ""},
		{"SIGMA–2025–0180", "Влияние городских зелёных зон на локальный температурный режим", "Оценивается охлаждающий эффект парков и дворового озеленения в условиях плотной застройки.", "Черновик результатов полевых измерений в трёх районах Москвы.", "Биология и медицина", "Исследовательская статья", "Требуются исправления", "", 0, "", "2025-05-03", "anna.kotova@sigma-science.ru", []string{"anna.kotova@sigma-science.ru"}, []string{"городская экология", "температура", "озеленение"}, ""},
		{"SIGMA–2025–0163", "Семантический анализ научных текстов на русском языке", "Предложена модель выделения научных утверждений и связей между ними в русскоязычных статьях.", "Описан корпус и базовая архитектура анализатора.", "Компьютерные науки", "Исследовательская статья", "На рецензировании", "", 0, "", "2025-05-03", "anna.kotova@sigma-science.ru", []string{"anna.kotova@sigma-science.ru"}, []string{"семантика", "научный текст"}, ""},
	}
	for _, paper := range papers {
		var id int64
		err := tx.QueryRow(ctx, `
			INSERT INTO articles (manuscript_code, title, abstract, body, category_id, publication_type, status, doi, reads, file_name, file_path, created_by, submitted_at, published_at)
			VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,
				NULLIF($13, '')::timestamptz,
				NULLIF($14, '')::timestamptz)
			RETURNING id`,
			paper.code, paper.title, paper.abstract, paper.body, cat[paper.category], paper.kind, paper.status, paper.doi, paper.reads,
			paper.file, paper.file, ids[paper.owner], paper.submitted, paper.published,
		).Scan(&id)
		if err != nil {
			return fmt.Errorf("article %s: %w", paper.code, err)
		}
		for i, email := range paper.authors {
			if _, err := tx.Exec(ctx, `INSERT INTO article_authors (article_id, user_id, author_order, corresponding) VALUES ($1,$2,$3,$4)`, id, ids[email], i+1, i == 0); err != nil {
				return err
			}
		}
		for _, word := range paper.keywords {
			if _, err := tx.Exec(ctx, `INSERT INTO keywords (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`, word); err != nil {
				return err
			}
			if _, err := tx.Exec(ctx, `
				INSERT INTO article_keywords (article_id, keyword_id)
				SELECT $2, id FROM keywords WHERE name = $1
				ON CONFLICT DO NOTHING`, word, id); err != nil {
				return err
			}
		}
		if _, err := tx.Exec(ctx, `INSERT INTO article_versions (article_id, version, title, abstract, body, file_name) VALUES ($1,1,$2,$3,$4,$5)`, id, paper.title, paper.abstract, paper.body, paper.file); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `INSERT INTO article_status_history (article_id, to_status, actor_id, comment) VALUES ($1,$2,$3,'Начальный статус')`, id, paper.status, ids[paper.owner]); err != nil {
			return err
		}
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO reviews (article_id, reviewer_id, deadline, decision, comment, draft)
		SELECT id, $1, DATE '2025-06-12', 'Ожидается', '', TRUE
		FROM articles WHERE manuscript_code = 'SIGMA–2025–0163'`, ids["m.sergeev@itmo.ru"]); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `
		INSERT INTO reviews (article_id, reviewer_id, deadline, decision, comment, score, draft)
		SELECT id, $1, DATE '2025-05-20', 'Требуются исправления',
		'Просьба уточнить доверительные интервалы к данным и ограничения выборки.', 3, FALSE
		FROM articles WHERE manuscript_code = 'SIGMA–2025–0180'`, ids["i.volkova@sechenov.ru"]); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `
		INSERT INTO notifications (user_id, title, body, target) VALUES
		($1, 'Требуются исправления', 'Рецензент оставил замечания к рукописи «Влияние городских зелёных зон на локальный температурный режим».', 'reviews'),
		($1, 'Рукопись передана рецензенту', 'SIGMA–2025–0163 «Семантический анализ научных текстов» поступила на экспертную оценку.', 'reviews')`, ids["anna.kotova@sigma-science.ru"]); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `INSERT INTO audit_logs (actor_id, action, entity, entity_id, details) VALUES ($1, 'seed', 'system', '1', 'Начальное наполнение портала')`, ids["admin@sigma-science.ru"]); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func Citations(ctx context.Context, pool *pgxpool.Pool) error {
	pairs := [][2]string{
		{"SIGMA–2025–0168", "SIGMA–2025–0174"},
		{"SIGMA–2025–0161", "SIGMA–2025–0174"},
		{"SIGMA–2025–0154", "SIGMA–2025–0174"},
		{"SIGMA–2025–0154", "SIGMA–2025–0168"},
		{"SIGMA–2025–0161", "SIGMA–2025–0168"},
	}
	for _, pair := range pairs {
		if _, err := pool.Exec(ctx, `
			INSERT INTO citations (citing_article_id, cited_article_id)
			SELECT src.id, dst.id
			FROM articles src, articles dst
			WHERE src.manuscript_code = $1 AND dst.manuscript_code = $2
			ON CONFLICT DO NOTHING`, pair[0], pair[1]); err != nil {
			return err
		}
	}
	return nil
}

func samplePDF() []byte {
	return []byte("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length 68>>stream\nBT /F1 18 Tf 72 760 Td (Nauchnyj portal Sigma) Tj ET\nendstream\nendobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\nxref\n0 6\ntrailer<</Size 6/Root 1 0 R>>\nstartxref\n0\n%%EOF\n")
}

import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { api, ArticleCard, AuthorCard, ScienceEvent } from "./api";
import { usePortal } from "./portal";

type Page =
  | "home"
  | "catalog"
  | "article"
  | "submit"
  | "reviews"
  | "profile"
  | "admin"
  | "login"
  | "authors"
  | "author"
  | "about"
  | "time";
type Navigate = (p: Page, anchor?: string) => void;
type IconName =
  | "search"
  | "arrow"
  | "bookmark"
  | "download"
  | "filter"
  | "upload"
  | "check"
  | "clock"
  | "bell"
  | "user"
  | "file"
  | "chart"
  | "users"
  | "folder"
  | "menu"
  | "close";

const articles = [
  {
    id: 1,
    title: "Адаптивные модели прогнозирования климатических изменений в Арктике",
    author: "Елена В. Морозова",
    category: "Науки о Земле",
    date: "18 мая 2025",
    reads: "2 841",
    abstract:
      "Предложена модель, объединяющая спутниковые наблюдения и данные наземных станций для уточнения региональных климатических прогнозов.",
  },
  {
    id: 2,
    title: "Квантовые алгоритмы оптимизации сложных транспортных систем",
    author: "Алексей И. Воронцов, Мария К. Ли",
    category: "Компьютерные науки",
    date: "12 мая 2025",
    reads: "1 927",
    abstract:
      "Исследуется применимость вариационных квантовых алгоритмов к задачам маршрутизации в условиях динамически меняющейся нагрузки.",
  },
  {
    id: 3,
    title: "Биоразлагаемые полимеры на основе целлюлозных нанокристаллов",
    author: "Тимур Р. Сафиуллин",
    category: "Материаловедение",
    date: "7 мая 2025",
    reads: "1 405",
    abstract:
      "Получены композиционные материалы с улучшенной прочностью и контролируемым периодом разложения в естественной среде.",
  },
  {
    id: 4,
    title: "Цифровая археология: реконструкция древних городских ландшафтов",
    author: "Дарья С. Орлова",
    category: "Гуманитарные науки",
    date: "29 апреля 2025",
    reads: "986",
    abstract:
      "Методика совмещает данные георадарной съёмки, архивные планы и пространственное моделирование исторических поселений.",
  },
];

const categories = [
  ["01", "Физика и астрономия", "428 публикаций"],
  ["02", "Биология и медицина", "612 публикаций"],
  ["03", "Компьютерные науки", "376 публикаций"],
  ["04", "Науки о Земле", "219 публикаций"],
  ["05", "Социальные науки", "294 публикации"],
  ["06", "Гуманитарные науки", "187 публикаций"],
];

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    arrow: (
      <>
        <path d="M5 12h14" />
        <path d="m14 7 5 5-5 5" />
      </>
    ),
    bookmark: <path d="M6 3h12v18l-6-4-6 4V3Z" />,
    download: (
      <>
        <path d="M12 3v12" />
        <path d="m7 10 5 5 5-5" />
        <path d="M4 21h16" />
      </>
    ),
    filter: (
      <>
        <path d="M4 6h16" />
        <path d="M7 12h10" />
        <path d="M10 18h4" />
      </>
    ),
    upload: (
      <>
        <path d="M12 16V4" />
        <path d="m7 9 5-5 5 5" />
        <path d="M4 20h16" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    file: (
      <>
        <path d="M6 3h8l4 4v14H6z" />
        <path d="M14 3v5h5" />
        <path d="M9 13h6M9 17h6" />
      </>
    ),
    chart: (
      <>
        <path d="M4 20V10" />
        <path d="M10 20V4" />
        <path d="M16 20v-7" />
        <path d="M22 20H2" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    folder: <path d="M3 6h7l2 2h9v11H3z" />,
    menu: (
      <>
        <path d="M4 7h16M4 12h16M4 17h16" />
      </>
    ),
    close: (
      <>
        <path d="m6 6 12 12M18 6 6 18" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

const initialNotifications = [
  {
    id: 1,
    kind: "revision",
    icon: "file" as IconName,
    title: "Требуются исправления",
    text: "Рецензент оставил замечания к рукописи «Влияние городских зелёных зон на локальный температурный режим».",
    time: "2 часа назад",
    target: "reviews" as Page,
    read: false,
  },
  {
    id: 2,
    kind: "review",
    icon: "clock" as IconName,
    title: "Рукопись передана рецензенту",
    text: "SIGMA–2025–0163 «Семантический анализ научных текстов» поступила на экспертную оценку.",
    time: "Вчера, 16:20",
    target: "reviews" as Page,
    read: false,
  },
  {
    id: 3,
    kind: "published",
    icon: "check" as IconName,
    title: "Статья опубликована",
    text: "«Адаптивные модели прогнозирования климатических изменений в Арктике» получила DOI и доступна в каталоге.",
    time: "18 мая",
    target: "article" as Page,
    read: false,
  },
  {
    id: 4,
    kind: "info",
    icon: "bookmark" as IconName,
    title: "Вашу статью процитировали",
    text: "Работа упомянута в публикации М. К. Ли «Графовые модели транспортной нагрузки».",
    time: "15 мая",
    target: "article" as Page,
    read: true,
  },
  {
    id: 5,
    kind: "info",
    icon: "user" as IconName,
    title: "Дополните профиль автора",
    text: "Укажите ORCID и научные интересы — так рецензентам и читателям проще найти ваши работы.",
    time: "12 мая",
    target: "profile" as Page,
    read: true,
  },
];

function Notifications({ go }: { go: (p: Page) => void }) {
  const { user } = usePortal();
  const [open, setOpen] = useState(false);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [items, setItems] = useState(initialNotifications);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!user) return;
    api
      .notifications()
      .then((list) => {
        if (!list.length) return;
        setItems(
          list.map((item) => ({
            id: item.id,
            kind: "info" as const,
            icon: "bell" as IconName,
            title: item.title,
            text: item.text,
            time: item.time,
            target: (item.target || "profile") as Page,
            read: item.read,
          })),
        );
      })
      .catch(() => undefined);
  }, [user]);
  const unread = items.filter((n) => !n.read).length;
  const visible = onlyUnread ? items.filter((n) => !n.read) : items;

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="notify" ref={ref}>
      <button
        className={open ? "icon-btn active" : "icon-btn"}
        aria-label={unread ? `Уведомления, непрочитанных: ${unread}` : "Уведомления"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon name="bell" />
        {unread > 0 && <span className="notify-count">{unread}</span>}
      </button>
      {open && (
        <div className="notify-panel" role="dialog" aria-label="Уведомления">
          <div className="notify-head">
            <b>Уведомления</b>
            <button
              disabled={!unread}
              onClick={() => {
                setItems(items.map((n) => ({ ...n, read: true })));
                if (user) api.readNotifications().catch(() => undefined);
              }}
            >
              Прочитать все
            </button>
          </div>
          <div className="notify-tabs">
            <button className={!onlyUnread ? "active" : ""} onClick={() => setOnlyUnread(false)}>
              Все <span>{items.length}</span>
            </button>
            <button className={onlyUnread ? "active" : ""} onClick={() => setOnlyUnread(true)}>
              Непрочитанные <span>{unread}</span>
            </button>
          </div>
          <ul className="notify-list">
            {visible.length ? (
              visible.map((n) => (
                <li key={n.id} className={n.read ? "" : "unread"}>
                  <button
                    className="notify-item"
                    onClick={() => {
                      setItems(items.map((i) => (i.id === n.id ? { ...i, read: true } : i)));
                      setOpen(false);
                      go(n.target);
                    }}
                  >
                    <span className={`notify-icon ${n.kind}`}>
                      <Icon name={n.icon} size={16} />
                    </span>
                    <span className="notify-body">
                      <b>{n.title}</b>
                      <span>{n.text}</span>
                      <small>{n.time}</small>
                    </span>
                  </button>
                  <button
                    className="notify-toggle"
                    aria-label={n.read ? "Отметить непрочитанным" : "Отметить прочитанным"}
                    title={n.read ? "Отметить непрочитанным" : "Отметить прочитанным"}
                    onClick={() =>
                      setItems(items.map((i) => (i.id === n.id ? { ...i, read: !i.read } : i)))
                    }
                  >
                    <i />
                  </button>
                </li>
              ))
            ) : (
              <li className="notify-empty">
                <Icon name="check" size={22} />
                <b>Все уведомления прочитаны</b>
                <span>Новые события по вашим рукописям появятся здесь.</span>
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

function Header({ page, navigate }: { page: Page; navigate: (p: Page) => void }) {
  const { user } = usePortal();
  const [open, setOpen] = useState(false);
  const go = (p: Page) => {
    navigate(p);
    setOpen(false);
  };
  return (
    <header className="site-header">
      <button className="brand" onClick={() => go("home")} aria-label="На главную">
        <span className="brand-mark">Σ</span>
        <span>
          <strong>СИГМА</strong>
          <small>научный портал</small>
        </span>
      </button>
      <nav className={open ? "main-nav open" : "main-nav"}>
        <button
          className={page === "catalog" || page === "article" ? "active" : ""}
          onClick={() => go("catalog")}
        >
          Публикации
        </button>
        <button className={page === "reviews" ? "active" : ""} onClick={() => go("reviews")}>
          Рецензирование
        </button>
        <button
          className={page === "authors" || page === "author" ? "active" : ""}
          onClick={() => go("authors")}
        >
          Авторы
        </button>
        <button className={page === "about" ? "active" : ""} onClick={() => go("about")}>
          О портале
        </button>
      </nav>
      <div className="header-actions">
        <Notifications go={go} />
        <button className="profile-chip" onClick={() => go(user ? "profile" : "login")}>
          <span>{user?.initials || "АК"}</span>
          <b>{user?.shortName || "Войти"}</b>
        </button>
        <button className="primary compact" onClick={() => go("submit")}>
          Подать статью
        </button>
      </div>
      <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Открыть меню">
        <Icon name={open ? "close" : "menu"} />
      </button>
    </header>
  );
}

function SectionHead({
  eyebrow,
  title,
  action,
  onAction,
}: {
  eyebrow?: string;
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="section-head">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
      </div>
      {action && (
        <button className="text-link" onClick={onAction}>
          {action}
          <Icon name="arrow" />
        </button>
      )}
    </div>
  );
}

function ArticleRow({
  article,
  rank,
  onOpen,
}: {
  article: ArticleCard;
  rank?: string;
  onOpen: () => void;
}) {
  return (
    <article className="article-row" onClick={onOpen}>
      {rank && <div className="rank">{rank}</div>}
      <div className="article-content">
        <span className="category">{article.category}</span>
        <h3>{article.title}</h3>
        <p>{article.abstract}</p>
        <div className="meta">
          <span>{article.author}</span>
          <i /> <span>{article.date}</span>
          {typeof article.citations === "number" && (
            <>
              <i /> <span>{article.citations} цит.</span>
            </>
          )}
        </div>
      </div>
      <button className="round-arrow" aria-label="Открыть статью">
        <Icon name="arrow" />
      </button>
    </article>
  );
}

function Home({ navigate }: { navigate: Navigate }) {
  const [query, setQuery] = useState("");
  const [latest, setLatest] = useState<ArticleCard[]>(articles);
  const [total, setTotal] = useState(0);
  const [directions, setDirections] = useState<{ code: string; name: string; label: string }[]>([]);
  useEffect(() => {
    api
      .articles({ pageSize: 3 })
      .then((page) => {
        if (page.items.length) setLatest(page.items);
        setTotal(page.total);
      })
      .catch(() => undefined);
    api
      .categories()
      .then(setDirections)
      .catch(() => undefined);
  }, []);
  const openCatalog = (text = query) => {
    sessionStorage.setItem("sigma-query", text.trim());
    navigate("catalog");
  };
  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    openCatalog();
  };
  return (
    <>
      <main>
        <section className="hero">
          <div className="hero-kicker">
            <span>Открытая наука</span>
            <span>Рецензируемые исследования</span>
            <span>ISSN 2949–1842</span>
          </div>
          <div className="hero-grid">
            <div className="hero-copy">
              <h1>
                Знание,
                <br />
                прошедшее <em>проверку</em>
              </h1>
              <p>
                Площадка для публикации, открытого обсуждения и рецензирования исследований
                российских учёных.
              </p>
              <form className="hero-search" onSubmit={submitSearch}>
                <Icon name="search" size={21} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Название, автор или ключевые слова"
                  aria-label="Поиск публикаций"
                />
                <button type="submit">Найти</button>
              </form>
              <div className="quick-tags">
                <span>Сейчас ищут:</span>
                <button type="button" onClick={() => openCatalog("машинное обучение")}>
                  машинное обучение
                </button>
                <button type="button" onClick={() => openCatalog("экология")}>
                  экология
                </button>
                <button type="button" onClick={() => openCatalog("квантовые")}>
                  квантовые системы
                </button>
              </div>
              <button className="primary time-launch" type="button" onClick={() => navigate("time")}>
                Научная машина времени <Icon name="arrow" />
              </button>
            </div>
            <aside className="hero-journal">
              <div className="issue-top">
                <span>СВЕЖИЙ ВЫПУСК</span>
                <b>№ 05 / 2025</b>
              </div>
              <div className="issue-symbol">∑</div>
              <h3>
                Новые методы.
                <br />
                Новые данные.
                <br />
                Новые вопросы.
              </h3>
              <button onClick={() => navigate("catalog")}>
                Смотреть {total || "…"} {total === 1 ? "публикацию" : "публикаций"} <Icon name="arrow" />
              </button>
            </aside>
          </div>
        </section>

        <section className="content-section">
          <SectionHead
            eyebrow="Новые исследования"
            title="Последние публикации"
            action="Все публикации"
            onAction={() => navigate("catalog")}
          />
          <div className="article-list">
            {latest.slice(0, 3).map((a) => (
              <ArticleRow key={a.id} article={a} onOpen={() => navigate("article", String(a.id))} />
            ))}
          </div>
        </section>

        <section className="categories-section">
          <SectionHead eyebrow="Навигатор" title="Научные направления" />
          <div className="category-grid">
            {(directions.length
              ? directions
              : categories.map(([code, name, label]) => ({ code, name, label }))
            ).map((item) => (
              <button
                key={item.code}
                onClick={() => {
                  sessionStorage.setItem("sigma-category", item.name);
                  navigate("catalog");
                }}
              >
                <span>{item.code}</span>
                <strong>{item.name}</strong>
                <small>{item.label}</small>
                <Icon name="arrow" />
              </button>
            ))}
          </div>
        </section>

        <section className="process-section">
          <div className="process-intro">
            <span className="eyebrow">Путь рукописи</span>
            <h2>Прозрачное рецензирование — от подачи до публикации</h2>
            <p>
              Каждый этап фиксируется в системе. Автор знает статус работы, сроки и видит замечания
              рецензента.
            </p>
            <button className="primary" onClick={() => navigate("submit")}>
              Начать публикацию <Icon name="arrow" />
            </button>
          </div>
          <ol className="process-list">
            <li>
              <span>01</span>
              <div>
                <b>Подача рукописи</b>
                <p>Заполните данные и загрузите текст исследования</p>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <b>Экспертная оценка</b>
                <p>Редактор назначит профильных рецензентов</p>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <b>Доработка</b>
                <p>Ответьте на замечания и загрузите новую версию</p>
              </div>
            </li>
            <li>
              <span>04</span>
              <div>
                <b>Публикация</b>
                <p>Статья получает DOI и появляется в каталоге</p>
              </div>
            </li>
          </ol>
        </section>
      </main>
    </>
  );
}

function Catalog({ navigate }: { navigate: Navigate }) {
  const [query, setQuery] = useState(() => sessionStorage.getItem("sigma-query") || "");
  const [category, setCategory] = useState(
    () => sessionStorage.getItem("sigma-category") || "Все направления",
  );
  const [types, setTypes] = useState<string[]>([
    "Исследовательская статья",
    "Обзор",
    "Краткое сообщение",
  ]);
  const [year, setYear] = useState("");
  const [sort, setSort] = useState("new");
  const [remote, setRemote] = useState<ArticleCard[] | null>(null);
  const [total, setTotal] = useState(articles.length);
  const [directionNames, setDirectionNames] = useState(categories.map((item) => item[1]));
  useEffect(() => {
    api
      .categories()
      .then((list) => {
        if (list.length) setDirectionNames(list.map((item) => item.name));
      })
      .catch(() => undefined);
  }, []);
  useEffect(() => {
    return () => {
      sessionStorage.removeItem("sigma-query");
      sessionStorage.removeItem("sigma-category");
    };
  }, []);
  const filtered = useMemo(
    () =>
      remote ??
      articles.filter(
        (a) =>
          (category === "Все направления" || a.category === category) &&
          (a.title + a.author + a.abstract).toLowerCase().includes(query.toLowerCase()),
      ),
    [query, category, remote],
  );
  useEffect(() => {
    const timer = window.setTimeout(() => {
      api
        .articles({
          q: query,
          category: category === "Все направления" ? "" : category,
          year: year || undefined,
          sort: sort === "citations" ? "citations" : "",
          type: types.length ? types.join(",") : "__none__",
          pageSize: 20,
        })
        .then((page) => {
          setRemote(page.items);
          setTotal(page.total);
        })
        .catch(() => setRemote(null));
    }, 200);
    return () => window.clearTimeout(timer);
  }, [query, category, year, sort, types]);
  return (
    <main className="page-main">
      <div className="page-title">
        <span className="eyebrow">Научная библиотека</span>
        <h1>Каталог публикаций</h1>
        <p>{total} рецензируемых исследований в открытом доступе</p>
      </div>
      <div className="catalog-layout">
        <aside className="filters">
          <div className="filter-heading">
            <b>Фильтры</b>
            <Icon name="filter" />
          </div>
          <label>
            Научное направление
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option>Все направления</option>
              {directionNames.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            Год публикации
            <select value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="">За всё время</option>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
              <option value="2023">2023</option>
            </select>
          </label>
          <div className="check-group">
            <span>Тип материала</span>
            {(
              [
                ["Исследовательская статья", "Исследовательская статья"],
                ["Обзор", "Обзор"],
                ["Краткое сообщение", "Краткое сообщение"],
              ] as const
            ).map(([value, label]) => (
              <label key={value}>
                <input
                  type="checkbox"
                  checked={types.includes(value)}
                  onChange={() =>
                    setTypes((current) =>
                      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
                    )
                  }
                />{" "}
                {label}
              </label>
            ))}
          </div>
          <button
            className="outline"
            onClick={() => {
              setCategory("Все направления");
              setQuery("");
              setYear("");
              setSort("new");
              setTypes(["Исследовательская статья", "Обзор", "Краткое сообщение"]);
            }}
          >
            Сбросить фильтры
          </button>
        </aside>
        <div className="catalog-content">
          <div className="catalog-toolbar">
            <div className="search-field">
              <Icon name="search" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Поиск по названию, автору, ключевым словам"
              />
            </div>
            <select aria-label="Сортировка" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="new">Сначала новые</option>
              <option value="citations">По цитируемости</option>
            </select>
          </div>
          <div className="results-caption">
            <span>
              Найдено: <b>{remote ? total : filtered.length}</b>
            </span>
            <span>Открытый доступ</span>
          </div>
          <div className="article-list">
            {filtered.length ? (
              filtered.map((a) => (
                <ArticleRow key={a.id} article={a} onOpen={() => navigate("article", String(a.id))} />
              ))
            ) : (
              <div className="empty">
                <b>Ничего не найдено</b>
                <p>Попробуйте изменить запрос или сбросить фильтры.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

function articleSections(body: string) {
  const grab = (name: string) => {
    const match = body.match(new RegExp(`\\[\\[${name}\\]\\]\\n?([\\s\\S]*?)(?=\\n\\[\\[|$)`));
    return (match?.[1] || "").trim();
  };
  if (!body.includes("[[intro]]")) {
    return { intro: body.trim(), methods: "", results: "", refs: [] as string[] };
  }
  return {
    intro: grab("intro"),
    methods: grab("methods"),
    results: grab("results"),
    refs: grab("refs")
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean),
  };
}

function encodeArticle(parts: { intro: string; methods: string; results: string; refs: string }) {
  return `[[intro]]\n${parts.intro.trim()}\n[[methods]]\n${parts.methods.trim()}\n[[results]]\n${parts.results.trim()}\n[[refs]]\n${parts.refs.trim()}`;
}

function ArticlePage({
  navigate,
  openAuthor,
  articleId,
}: {
  navigate: (p: Page) => void;
  openAuthor: (id: number) => void;
  articleId: number;
}) {
  const { user } = usePortal();
  const [view, setView] = useState<ArticleCard | null>(null);
  const [missing, setMissing] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    setMissing(false);
    api
      .article(articleId)
      .then((item) => {
        setView(item);
        setMissing(false);
      })
      .catch(() => {
        setView(null);
        setMissing(true);
      });
  }, [articleId]);
  useEffect(() => {
    if (!user) {
      setSaved(false);
      return;
    }
    api
      .bookmarks()
      .then((list) => setSaved(list.some((item) => item.id === articleId)))
      .catch(() => undefined);
  }, [user, articleId]);
  if (missing || !view) {
    return (
      <main className="page-main">
        <div className="empty">
          <b>{missing ? "Публикация не найдена" : "Загрузка"}</b>
          <p>{missing ? "Статья снята или ещё не опубликована." : "Открываем текст статьи."}</p>
        </div>
      </main>
    );
  }
  const title = view.title;
  const abstract = view.abstract;
  const authorName = view.author;
  const category = view.category;
  const date = view.date;
  const doi = view.doi;
  const keywords = view?.keywords?.length ? view.keywords.join(", ") : "ключевые слова не указаны";
  const sections = articleSections(view.body || "");
  return (
    <main className="article-page">
      <div className="breadcrumbs">
        <button onClick={() => navigate("catalog")}>Публикации</button>
        <span>/</span>
        <span>{category}</span>
      </div>
      <article className="paper">
        <header>
          <span className="category">
            {category} · {view?.publicationType || "Исследовательская статья"}
          </span>
          <h1>{title}</h1>
          <div className="paper-authors">
            <div className="avatar">ЕМ</div>
            <div>
              <button
                className="author-link"
                onClick={() => {
                  const firstAuthor = authorName.split(",")[0];
                  api
                    .authors()
                    .then((list) => {
                      const match = list.find((person) => {
                        const parts = person.name.split(" ");
                        return (
                          firstAuthor.includes(parts[0]) &&
                          firstAuthor.includes(parts[parts.length - 1])
                        );
                      });
                      openAuthor(match?.id || 1);
                    })
                    .catch(() => openAuthor(1));
                }}
              >
                {authorName}
              </button>
              <span>{view.organization || "Автор портала СИГМА"}</span>
            </div>
          </div>
          <div className="paper-data">
            <span>Опубликовано {date}</span>
            <span>DOI: {doi || "присваивается после публикации"}</span>
            <span>{view.citations ?? 0} цитирований</span>
          </div>
        </header>
        <div className="paper-layout">
          <aside className="paper-tools">
            <button
              onClick={() => {
                if (!user) {
                  navigate("login");
                  return;
                }
                api
                  .bookmark(view.id)
                  .then((result) => setSaved(result.saved))
                  .catch(() => undefined);
              }}
            >
              <Icon name="bookmark" />
              <span>{saved ? "В закладках" : "Сохранить"}</span>
            </button>
            <button
              onClick={() => {
                if (view?.fileName) window.location.href = `/api/articles/${view.id}/file`;
              }}
            >
              <Icon name="download" />
              <span>PDF</span>
            </button>
          </aside>
          <div className="paper-body">
            <section className="abstract" id="abstract">
              <h2>Аннотация</h2>
              <p>{abstract}</p>
              <div className="keywords">
                <b>Ключевые слова:</b> {keywords}
              </div>
            </section>
            {sections.intro && (
              <section id="intro">
                <h2>1. Введение</h2>
                {sections.intro.split(/\n\n+/).map((paragraph) => (
                  <p key={paragraph.slice(0, 24)}>{paragraph}</p>
                ))}
              </section>
            )}
            {sections.methods && (
              <section id="methods">
                <h2>2. Материалы и методы</h2>
                {sections.methods.split(/\n\n+/).map((paragraph) => (
                  <p key={paragraph.slice(0, 24)}>{paragraph}</p>
                ))}
              </section>
            )}
            {sections.results && (
              <section id="results">
                <h2>3. Результаты</h2>
                {sections.results.split(/\n\n+/).map((paragraph) => (
                  <p key={paragraph.slice(0, 24)}>{paragraph}</p>
                ))}
              </section>
            )}
            {sections.refs.length > 0 && (
              <section id="refs">
                <h2>Литература</h2>
                <ol className="references">
                  {sections.refs.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ol>
              </section>
            )}
          </div>
          <aside className="contents">
            <b>Содержание</b>
            <a href="#abstract">Аннотация</a>
            {sections.intro && <a href="#intro">1. Введение</a>}
            {sections.methods && <a href="#methods">2. Материалы и методы</a>}
            {sections.results && <a href="#results">3. Результаты</a>}
            {sections.refs.length > 0 && <a href="#refs">Литература</a>}
          </aside>
        </div>
      </article>
    </main>
  );
}

function SubmitPage({ navigate }: { navigate: (p: Page) => void }) {
  const { user } = usePortal();
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState("");
  const [abstract, setAbstract] = useState("");
  const [file, setFile] = useState("");
  const [upload, setUpload] = useState<File | null>(null);
  const [category, setCategory] = useState("");
  const [kind, setKind] = useState("Исследовательская статья");
  const [keywords, setKeywords] = useState("");
  const [intro, setIntro] = useState("");
  const [methods, setMethods] = useState("");
  const [results, setResults] = useState("");
  const [refs, setRefs] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const saveDraft = (submit: boolean) => {
    if (!user) {
      navigate("login");
      return;
    }
    if (!title.trim() || abstract.length < 40 || intro.length < 40 || methods.length < 40 || !category) {
      setError("Заполните название, аннотацию, введение и раздел «Материалы и методы».");
      setStep(1);
      return;
    }
    setPending(true);
    setError("");
    api
      .createArticle({
        title,
        abstract,
        body: encodeArticle({ intro, methods, results, refs }),
        category,
        publicationType: kind,
        keywords: keywords.split(",").map((item) => item.trim()).filter(Boolean),
      })
      .then(async (created) => {
        if (upload) await api.upload(created.id, upload);
        if (submit) await api.submitArticle(created.id);
        navigate(submit ? "reviews" : "profile");
      })
      .catch((reason: Error) => setError(reason.message))
      .finally(() => setPending(false));
  };
  const next = () => {
    if (step === 1 && (!title.trim() || abstract.length < 40 || intro.length < 40 || methods.length < 40)) {
      setError("Заполните название, аннотацию, введение и материалы и методы (не менее 40 символов).");
      return;
    }
    setError("");
    setStep(Math.min(3, step + 1));
  };
  return (
    <main className="page-main submit-page">
      <div className="page-title">
        <span className="eyebrow">Новая рукопись</span>
        <h1>Подача статьи</h1>
        <p>Черновик сохраняется автоматически</p>
      </div>
      <div className="stepper">
        {["Основные сведения", "Авторы и файл", "Проверка"].map((s, i) => (
          <div className={step >= i + 1 ? "active" : ""} key={s}>
            <span>{step > i + 1 ? <Icon name="check" /> : i + 1}</span>
            <b>{s}</b>
          </div>
        ))}
      </div>
      <div className="form-shell">
        {step === 1 && (
          <div className="form-section">
            <h2>Основные сведения</h2>
            <p>Укажите информацию так, как она должна отображаться после публикации.</p>
            <label>
              Название статьи <em>*</em>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Полное название исследования"
              />
            </label>
            <label>
              Аннотация <em>*</em>
              <textarea
                value={abstract}
                onChange={(e) => setAbstract(e.target.value)}
                placeholder="Кратко опишите цель, методы и основные результаты исследования"
              />
              <small>{abstract.length} / 2 000</small>
            </label>
            <div className="two-cols">
              <label>
                Научное направление
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="">Выберите направление</option>
                  {categories.map((c) => (
                    <option key={c[1]}>{c[1]}</option>
                  ))}
                  <option>Материаловедение</option>
                </select>
              </label>
              <label>
                Тип публикации
                <select value={kind} onChange={(e) => setKind(e.target.value)}>
                  <option>Исследовательская статья</option>
                  <option>Обзор</option>
                  <option>Краткое сообщение</option>
                </select>
              </label>
            </div>
            <label>
              Ключевые слова
              <input
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="Например: климат, моделирование, Арктика"
              />
            </label>
            <label>
              Введение <em>*</em>
              <textarea
                value={intro}
                onChange={(e) => setIntro(e.target.value)}
                placeholder="Зачем проведено исследование и какой вопрос оно закрывает"
              />
              <small>{intro.length} символов</small>
            </label>
            <label>
              Материалы и методы <em>*</em>
              <textarea
                value={methods}
                onChange={(e) => setMethods(e.target.value)}
                placeholder="Данные, приборы, выборка и способ расчёта"
              />
              <small>{methods.length} символов</small>
            </label>
            <label>
              Результаты
              <textarea
                value={results}
                onChange={(e) => setResults(e.target.value)}
                placeholder="Что получилось измерить или показать"
              />
            </label>
            <label>
              Литература
              <textarea
                value={refs}
                onChange={(e) => setRefs(e.target.value)}
                placeholder="Каждый источник с новой строки"
              />
            </label>
          </div>
        )}
        {step === 2 && (
          <div className="form-section">
            <h2>Авторы и рукопись</h2>
            <p>Добавьте соавторов и загрузите обезличенную версию статьи.</p>
            <div className="author-entry">
              <div className="avatar">{user?.initials || "АК"}</div>
              <div>
                <b>{user?.fullName || "Анна Сергеевна Котова"}</b>
                <span>Ответственный автор · {user?.email || "anna.kotova@example.ru"}</span>
              </div>
              <button>Изменить</button>
            </div>
            <button className="outline add-author">+ Добавить соавтора</button>
            <label className="upload-zone">
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={(e) => {
                  const picked = e.target.files?.[0];
                  setUpload(picked || null);
                  setFile(picked?.name || "");
                }}
              />
              <Icon name="upload" size={28} />
              <b>{file || "Перетащите файл рукописи сюда"}</b>
              <span>
                {file ? "Файл готов к загрузке" : "или выберите на компьютере · PDF, DOCX до 30 МБ"}
              </span>
            </label>
          </div>
        )}
        {step === 3 && (
          <div className="form-section review-submit">
            <div className="success-mark">
              <Icon name="check" size={30} />
            </div>
            <h2>Проверьте данные перед отправкой</h2>
            <div className="summary-row">
              <span>Название</span>
              <b>{title || "Адаптивные модели прогнозирования климатических изменений"}</b>
            </div>
            <div className="summary-row">
              <span>Автор</span>
              <b>{user?.fullName || "Анна Сергеевна Котова"}</b>
            </div>
            <div className="summary-row">
              <span>Файл</span>
              <b>{file || "manuscript_v1.pdf"}</b>
            </div>
            <label className="consent">
              <input type="checkbox" defaultChecked /> Подтверждаю оригинальность работы и согласие
              всех соавторов на публикацию.
            </label>
          </div>
        )}
        {error && <div className="form-error">{error}</div>}
        <div className="form-actions">
          {step > 1 ? (
            <button className="outline" onClick={() => setStep(step - 1)}>
              Назад
            </button>
          ) : (
            <button className="text-link" onClick={() => saveDraft(false)} disabled={pending}>
              Сохранить черновик
            </button>
          )}
          <button
            className="primary"
            disabled={pending}
            onClick={() => (step === 3 ? saveDraft(true) : next())}
          >
            {step === 3 ? "Отправить на рецензирование" : "Продолжить"} <Icon name="arrow" />
          </button>
        </div>
      </div>
    </main>
  );
}

function reviewStep(status: string | undefined) {
  const labels = ["Подана", "В редакции", "Рецензия", "Доработка", "Решение"];
  const active = status === "Требуются исправления" ? 3 : status === "Опубликована" || status === "Одобрена" ? 4 : status === "На рецензировании" || status === "Повторно отправлена" ? 2 : 1;
  return labels.map((label, step) => ({ label, state: step < active ? "done" : step === active ? "current" : "" }));
}

function Reviews({ navigate }: { navigate: Navigate }) {
  const { user } = usePortal();
  const [mine, setMine] = useState<ArticleCard[]>([]);
  const [notes, setNotes] = useState<
    {
      id: number;
      articleId: number;
      title: string;
      manuscriptCode: string;
      comment: string;
      decision: string;
      reviewer: string;
      deadline: string;
      score: number;
      draft: boolean;
      reviewerId: number;
      articleStatus: string;
    }[]
  >([]);
  const [message, setMessage] = useState("");
  const [openNote, setOpenNote] = useState<number | null>(null);
  const [busy, setBusy] = useState(0);
  const reload = () => {
    if (!user) return Promise.resolve();
    return Promise.all([api.mine().then((page) => setMine(page.items)), api.reviews().then(setNotes)]).then(
      () => undefined,
    );
  };
  useEffect(() => {
    reload().catch(() => undefined);
  }, [user]);
  const sendRevision = (article: ArticleCard, file: File | undefined) => {
    setBusy(article.id);
    const task = file ? api.upload(article.id, file) : Promise.resolve({ fileName: "" });
    task
      .then(() => api.submitArticle(article.id))
      .then(() => {
        setMessage("Исправленная версия отправлена редакции");
        return reload();
      })
      .catch((reason: Error) => setMessage(reason.message))
      .finally(() => setBusy(0));
  };
  const saveDecision = (event: FormEvent<HTMLFormElement>, reviewId: number, draft: boolean) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const decision = String(data.get("decision") || "");
    const comment = String(data.get("comment") || "").trim();
    if (!draft && (decision === "" || decision === "Ожидается")) {
      setMessage("Выберите решение: «Принять», «Требуются исправления» или «Отклонить». Пока стоит «Ожидается», редакция заключение не получает.");
      return;
    }
    if (!draft && comment === "") {
      setMessage("Напишите текст рецензии. Без текста сервер решение не сохраняет.");
      return;
    }
    api
      .saveReview(reviewId, {
        decision,
        comment,
        score: Number(data.get("score") || 0),
        draft,
      })
      .then(() => {
        setMessage(
          draft
            ? "Черновик сохранён. Автор его не видит, пока вы не нажмёте «Отправить рецензию»."
            : `Решение «${decision}» отправлено автору и в панель администратора.`,
        );
        return reload();
      })
      .catch((reason: Error) => setMessage(reason.message));
  };
  if (!user) {
    return (
      <main className="page-main">
        <div className="page-title">
          <span className="eyebrow">Личный кабинет</span>
          <h1>Рецензирование</h1>
          <p>Войдите, чтобы видеть свои рукописи или назначенные вам рецензии.</p>
          <button className="primary" onClick={() => navigate("login")}>
            Войти
          </button>
        </div>
      </main>
    );
  }
  const staff = user.role === "Рецензент" || user.role === "Администратор";
  const queue = notes.filter(
    (item) => item.articleStatus !== "Опубликована" && (item.draft || item.decision === "Ожидается"),
  );
  const published = mine.filter((item) => item.status === "Опубликована").length;
  const pending = mine.length - published;
  const authorNotes = notes.filter((item) => !item.draft);
  return (
    <main className="page-main">
      <div className="page-title row-title">
        <div>
          <span className="eyebrow">Личный кабинет</span>
          <h1>Рецензирование</h1>
          <p>
            {staff
              ? "Рукописи, по которым решение ещё не отправлено"
              : "Статусы рукописей и замечания рецензентов"}
          </p>
        </div>
        <div className="status-legend">
          {staff ? (
            <span>
              <i className="orange" />
              {queue.length} в работе
            </span>
          ) : (
            <>
              <span>
                <i className="green" />
                {published} опубликовано
              </span>
              <span>
                <i className="orange" />
                {pending} в работе
              </span>
            </>
          )}
        </div>
      </div>
      {message && <div className="form-error">{message}</div>}
      {staff && queue.length === 0 && (
        <div className="empty">
          <b>Назначенных рукописей нет</b>
          <p>Карточка появляется после назначения рецензента и уходит отсюда, когда решение отправлено в панель администратора.</p>
        </div>
      )}
      {!staff && mine.length === 0 && (
        <div className="empty">
          <b>Рукописей пока нет</b>
          <p>Подайте статью, и здесь появится её статус и рецензии.</p>
          <button className="primary" onClick={() => navigate("submit")}>
            Подать рукопись
          </button>
        </div>
      )}
      {!staff && mine.map((item) => {
        const note = authorNotes.find((entry) => entry.articleId === item.id);
        const steps = reviewStep(item.status);
        return (
          <div className="review-card featured" key={item.id}>
            <div className="review-top">
              <div>
                <span className="manuscript-id">{item.manuscriptCode}</span>
                <h2>{item.title}</h2>
                <p>
                  Обновлена {item.date} · {item.status}
                </p>
              </div>
              <span className={`status ${item.status === "Опубликована" ? "published" : "revision"}`}>{item.status}</span>
            </div>
            <div className="timeline">
              {steps.map((step, index) => (
                <div key={step.label} className={step.state}>
                  <span>{step.state === "done" ? <Icon name="check" /> : index + 1}</span>
                  <b>{step.label}</b>
                  <small>{step.state === "current" ? item.status : step.state === "done" ? "пройден" : "—"}</small>
                </div>
              ))}
            </div>
            {note && (
              <div className="review-note">
                <div className="reviewer-avatar">{note.reviewer.slice(0, 1) || "R"}</div>
                <div>
                  <span>
                    {note.reviewer} · решение «{note.decision}» · оценка {note.score || "—"}
                  </span>
                  <b>Текст рецензии</b>
                  <p>{openNote === note.id ? note.comment : note.comment.slice(0, 220)}</p>
                  {note.comment.length > 220 && (
                    <button className="text-link" onClick={() => setOpenNote(openNote === note.id ? null : note.id)}>
                      {openNote === note.id ? "Свернуть" : "Смотреть полную рецензию"} <Icon name="arrow" />
                    </button>
                  )}
                </div>
              </div>
            )}
            {item.status === "Требуются исправления" && (
              <div className="revision-action">
                <div>
                  <b>Загрузите исправленную версию</b>
                  <span>Файл не обязателен: можно отправить текст повторно без новой версии.</span>
                </div>
                <label className="primary">
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    hidden
                    disabled={busy === item.id}
                    onChange={(event) => sendRevision(item, event.target.files?.[0])}
                  />
                  <Icon name="upload" />
                  {busy === item.id ? "Отправка" : "Загрузить и отправить"}
                </label>
                <button className="outline" disabled={busy === item.id} onClick={() => sendRevision(item, undefined)}>
                  Отправить без файла
                </button>
              </div>
            )}
            <button className="text-link" onClick={() => navigate("article", String(item.id))}>
              Открыть рукопись <Icon name="arrow" />
            </button>
          </div>
        );
      })}
      {staff &&
        queue.map((item) => (
          <form className="review-card review-form" key={`review-${item.id}-${item.decision}-${item.draft}`} onSubmit={(event) => saveDecision(event, item.id, false)}>
            <span className="manuscript-id">{item.manuscriptCode}</span>
            <h3>{item.title}</h3>
            <p>
              Статус рукописи: {item.articleStatus} · срок {item.deadline || "не задан"}
            </p>
            <button type="button" className="text-link" onClick={() => navigate("article", String(item.articleId))}>
              Читать рукопись <Icon name="arrow" />
            </button>
            <label>
              Оценка
              <select name="score" defaultValue={String(item.score || 4)}>
                <option value="5">5</option>
                <option value="4">4</option>
                <option value="3">3</option>
                <option value="2">2</option>
                <option value="1">1</option>
              </select>
            </label>
            <label>
              Решение
              <select name="decision" defaultValue={item.decision}>
                <option>Ожидается</option>
                <option>Принять</option>
                <option>Требуются исправления</option>
                <option>Отклонить</option>
              </select>
            </label>
            <label>
              Текст рецензии
              <textarea name="comment" defaultValue={item.comment} required placeholder="Замечания автору" />
            </label>
            <div className="form-actions">
              <button
                className="outline"
                type="button"
                onClick={(event) => {
                  const form = event.currentTarget.form;
                  if (form) saveDecision({ preventDefault() {}, currentTarget: form } as FormEvent<HTMLFormElement>, item.id, true);
                }}
              >
                Сохранить черновик
              </button>
              <button className="primary">Отправить рецензию</button>
            </div>
            {!item.draft && item.decision !== "Ожидается" && (
              <p>Решение «{item.decision}» уже отправлено редакции.</p>
            )}
          </form>
        ))}
    </main>
  );
}

function Admin({ navigate }: { navigate: (p: Page) => void }) {
  const [tab, setTab] = useState("Статьи");
  const [editor, setEditor] = useState<{
    kind: "article" | "review" | "user" | "role";
    id?: number;
  } | null>(null);
  const [search, setSearch] = useState("");
  const [blocked, setBlocked] = useState<string[]>([]);
  const [approved, setApproved] = useState<number[]>([]);
  const [deletedArticles, setDeletedArticles] = useState<number[]>([]);
  const [articleChanges, setArticleChanges] = useState<
    Record<number, { title: string; category: string; status: string }>
  >({});
  const [assignments, setAssignments] = useState<
    {
      id: number;
      articleId: number;
      reviewer: string;
      reviewerId: number;
      deadline: string;
      decision: string;
      draft: boolean;
      comment: string;
    }[]
  >([]);
  const [assignError, setAssignError] = useState("");
  const [addedUsers, setAddedUsers] = useState<string[][]>([]);
  const [configuredRoles, setConfiguredRoles] = useState<number[]>([]);
  const [category, setCategory] = useState("");
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [removedFiles, setRemovedFiles] = useState<string[]>([]);
  const nav = ["Обзор", "Пользователи", "Статьи", "Рецензии", "Категории", "Роли", "Файлы"];
  const users = [
    ["Елена Морозова", "elena.morozova@igras.ru", "Автор", "12 статей"],
    ["Михаил Сергеев", "m.sergeev@itmo.ru", "Рецензент", "8 рецензий"],
    ["Дарья Орлова", "d.orlova@history.ru", "Автор", "5 статей"],
    ["Ирина Волкова", "i.volkova@med.ru", "Рецензент", "14 рецензий"],
  ];
  const { user } = usePortal();
  const [directory, setDirectory] = useState(users);
  const [records, setRecords] = useState<ArticleCard[]>(articles);
  const [userIds, setUserIds] = useState<Record<string, number>>({});
  const [stats, setStats] = useState<{
    published: number;
    reviewing: number;
    users: number;
    waiting: number;
  } | null>(null);
  const [activity, setActivity] = useState<{ time: string; action: string; details: string; actor: string }[]>([]);
  const [library, setLibrary] = useState<{ id: number; name: string; owner: string; size: string; uploaded: string }[]>([]);
  useEffect(() => {
    if (user?.role !== "Администратор") return;
    api
      .adminArticles()
      .then((list) => {
        if (list.length) setRecords(list);
      })
      .catch(() => undefined);
    api
      .reviews()
      .then(setAssignments)
      .catch(() => undefined);
    api
      .adminUsers()
      .then((list) => {
        setDirectory(list.map((item) => [item.name, item.email, item.role, item.activity]));
        setBlocked(list.filter((item) => item.blocked).map((item) => item.email));
        setUserIds(Object.fromEntries(list.map((item) => [item.email, item.id])));
      })
      .catch(() => undefined);
    api
      .dashboard()
      .then(setStats)
      .catch(() => undefined);
    api
      .audit()
      .then(setActivity)
      .catch(() => undefined);
    api
      .files()
      .then(setLibrary)
      .catch(() => undefined);
  }, [user]);
  const reloadDesk = () =>
    Promise.all([api.adminArticles(), api.reviews()]).then(([list, notes]) => {
      if (list.length) setRecords(list);
      setAssignments(notes);
    });
  const title = (name: string, description: string, action?: ReactNode) => (
    <div className="admin-page-toolbar">
      <div>
        <h2>{name}</h2>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
  const manuscript = (article: ArticleCard, index: number) => (
    <div className="manuscript-cell">
      <small>{(article as ArticleCard).manuscriptCode || `SIGMA–2025–0${174 - index}`}</small>
      <b>{articleChanges[article.id]?.title || article.title}</b>
      <span>{article.author}</span>
    </div>
  );

  const overview = (
    <>
      <div className="stats-grid">
        <div>
          <span>Всего публикаций</span>
          <b>{stats ? stats.published.toLocaleString("ru-RU") : "2 116"}</b>
          <small>+48 за месяц</small>
        </div>
        <div>
          <span>На рецензировании</span>
          <b>{stats ? stats.reviewing : 84}</b>
          <small>12 ждут назначения</small>
        </div>
        <div>
          <span>Пользователи</span>
          <b>{stats ? stats.users.toLocaleString("ru-RU") : "5 842"}</b>
          <small>+126 за месяц</small>
        </div>
        <div>
          <span>Средний срок проверки</span>
          <b>
            18 <em>дней</em>
          </b>
          <small>−2 дня к апрелю</small>
        </div>
      </div>
      <div className="admin-grid">
        <section className="admin-panel">
          <div className="panel-head">
            <div>
              <h2>Требуют внимания</h2>
              <span>Новые рукописи без рецензента</span>
            </div>
            <button onClick={() => setTab("Статьи")}>Все статьи</button>
          </div>
          <div className="admin-table">
            {(records.some((item) => item.status && item.status !== "Опубликована")
              ? records.filter((item) => item.status !== "Опубликована")
              : records
            )
              .slice(0, 3)
              .map((a) => (
              <div className="table-row" key={a.id}>
                <span className="doc-icon">
                  <Icon name="file" />
                </span>
                <div>
                  <b>{a.title}</b>
                  <span>
                    {a.author} · {a.date}
                  </span>
                </div>
                <span className="status new">{a.status || "Новая"}</span>
                <button onClick={() => setTab("Рецензии")}>
                  Назначить <Icon name="arrow" />
                </button>
              </div>
            ))}
          </div>
        </section>
        <section className="admin-panel activity">
          <div className="panel-head">
            <div>
              <h2>Последние действия</h2>
              <span>Журнал действий</span>
            </div>
          </div>
          <ul>
            {activity.length ? (
              activity.slice(0, 8).map((item) => (
                <li key={`${item.time}-${item.action}-${item.details}`}>
                  <span className="activity-icon gray">
                    <Icon name="file" />
                  </span>
                  <p>
                    <b>{item.action}</b>
                    {item.actor}. {item.details}
                    <small>{item.time}</small>
                  </p>
                </li>
              ))
            ) : (
              <li>
                <p>
                  <b>Записей пока нет</b>
                </p>
              </li>
            )}
          </ul>
        </section>
      </div>
    </>
  );

  const userPage = (
    <>
      {title(
        "Пользователи",
        "Аккаунты, роли и доступ к платформе",
        <button className="admin-primary" onClick={() => setEditor({ kind: "user" })}>
          + Добавить пользователя
        </button>,
      )}
      <div className="admin-controls">
        <div className="admin-search">
          <Icon name="search" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Имя или электронная почта"
          />
        </div>
        <select>
          <option>Все роли</option>
          <option>Автор</option>
          <option>Рецензент</option>
        </select>
      </div>
      <section className="admin-panel data-panel">
        <div className="data-head user-columns">
          <span>Пользователь</span>
          <span>Роль</span>
          <span>Активность</span>
          <span className="span-two">Статус и действия</span>
        </div>
        {[...directory, ...addedUsers]
          .filter((u) => `${u[0]} ${u[1]}`.toLowerCase().includes(search.toLowerCase()))
          .map((u) => {
            const isBlocked = blocked.includes(u[1]);
            return (
              <div className="data-row user-columns" key={u[1]}>
                <div className="person-cell">
                  <span className="avatar">
                    {u[0]
                      .split(" ")
                      .map((w) => w[0])
                      .join("")}
                  </span>
                  <div>
                    <b>{u[0]}</b>
                    <small>{u[1]}</small>
                  </div>
                </div>
                <select
                  defaultValue={u[2]}
                  onChange={(event) => {
                    const id = userIds[u[1]];
                    if (id) api.setRole(id, event.target.value).catch(() => undefined);
                  }}
                >
                  <option>Автор</option>
                  <option>Рецензент</option>
                  <option>Администратор</option>
                </select>
                <span>{u[3]}</span>
                <span className={`admin-badge ${isBlocked ? "blocked" : "active"}`}>
                  {isBlocked ? "Заблокирован" : "Активен"}
                </span>
                <button
                  className="row-action"
                  onClick={() => {
                    const id = userIds[u[1]];
                    if (id) api.setBlocked(id, !isBlocked).catch(() => undefined);
                    setBlocked(isBlocked ? blocked.filter((x) => x !== u[1]) : [...blocked, u[1]]);
                  }}
                >
                  {isBlocked ? "Разблокировать" : "Заблокировать"}
                </button>
              </div>
            );
          })}
      </section>
    </>
  );

  const articlePage = (
    <>
      {title("Статьи", "Проверка материалов и управление публикациями")}
      <div className="admin-controls">
        <div className="admin-search">
          <Icon name="search" />
          <input placeholder="Название, автор или ID рукописи" />
        </div>
        <select>
          <option>Все статусы</option>
          <option>Новые</option>
          <option>На проверке</option>
        </select>
      </div>
      <section className="admin-panel data-panel">
        <div className="data-head article-columns">
          <span>Рукопись</span>
          <span>Направление</span>
          <span>Подана</span>
          <span>Статус</span>
        </div>
        {records
          .filter((article) => !deletedArticles.includes(article.id))
          .map((a, i) => {
            const done = approved.includes(a.id);
            const changedStatus = articleChanges[a.id]?.status;
            return (
              <div className="data-row article-columns" key={a.id}>
                {manuscript(a, i)}
                <span>{articleChanges[a.id]?.category || a.category}</span>
                <span>{a.date}</span>
                <div className="status-actions">
                  <span className={`admin-badge ${done ? "active" : i ? "reviewing" : "warning"}`}>
                    {changedStatus || a.status || (done ? "Одобрена" : i ? "На проверке" : "Новая")}
                  </span>
                  <button
                    className="manage-button"
                    onClick={() => setEditor({ kind: "article", id: a.id })}
                  >
                    Управлять
                  </button>
                </div>
              </div>
            );
          })}
      </section>
    </>
  );

  const reviewPage = (
    <>
      {title("Рецензии", "Назначение экспертов и контроль сроков")}
      <div className="review-summary">
        <div>
          <b>{records.filter((item) => item.status !== "Опубликована" && !assignments.some((note) => note.articleId === item.id)).length}</b>
          <span>Ждут назначения</span>
        </div>
        <div>
          <b>{assignments.filter((note) => note.draft || note.decision === "Ожидается").length}</b>
          <span>У рецензента</span>
        </div>
        <div>
          <b>{assignments.filter((note) => !note.draft && note.decision !== "Ожидается").length}</b>
          <span>Решение получено</span>
        </div>
      </div>
      <section className="admin-panel data-panel">
        <div className="data-head review-columns">
          <span>Рукопись</span>
          <span>Дата подачи</span>
          <span>Рецензент</span>
          <span>Срок</span>
          <span>Решение и действия</span>
        </div>
        {records
          .filter((article) => article.status !== "Опубликована" && !deletedArticles.includes(article.id))
          .map((a, i) => {
            const review = assignments.find((note) => note.articleId === a.id);
            const sent = Boolean(review && !review.draft && review.decision !== "Ожидается");
            return (
              <div className="data-row review-columns" key={a.id}>
                {manuscript(a, i)}
                <span>{a.date}</span>
                <div className="reviewer-cell">
                  {review ? (
                    <>
                      <span className="avatar">{review.reviewer.slice(0, 1) || "Р"}</span>
                      <b>{review.reviewer}</b>
                    </>
                  ) : (
                    <span className="not-assigned">Не назначен</span>
                  )}
                </div>
                <span>{review?.deadline || "—"}</span>
                <div className="status-actions">
                  <span className={`admin-badge ${sent ? "active" : "reviewing"}`}>
                    {sent ? review?.decision : review ? "Ожидает решения" : "Не назначен"}
                  </span>
                  <button
                    className="manage-button"
                    onClick={() => {
                      setAssignError("");
                      setEditor({ kind: "review", id: a.id });
                    }}
                  >
                    {review ? "Управлять" : "Назначить"}
                  </button>
                </div>
              </div>
            );
          })}
      </section>
    </>
  );

  const categoryPage = (
    <>
      {title(
        "Категории",
        "Научные направления каталога",
        <form
          className="inline-add"
          onSubmit={(e) => {
            e.preventDefault();
            if (category.trim()) {
              const name = category.trim();
              api.addCategory(name).catch(() => undefined);
              setCustomCategories([...customCategories, name]);
              setCategory("");
            }
          }}
        >
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Новое направление"
          />
          <button className="admin-primary">Добавить</button>
        </form>,
      )}
      <div className="admin-category-grid">
        {[...categories.map((c) => c[1]), ...customCategories].map((c, i) => (
          <article key={c}>
            <span>{String(i + 1).padStart(2, "0")}</span>
            <h3>{c}</h3>
            <p>{i < categories.length ? categories[i][2] : "0 публикаций"}</p>
            <button
              disabled={i < categories.length}
              onClick={() => setCustomCategories(customCategories.filter((x) => x !== c))}
            >
              {i < categories.length ? "Системная" : "Удалить"}
            </button>
          </article>
        ))}
      </div>
    </>
  );

  const rolePage = (
    <>
      {title("Роли и права", "Доступ пользователей к функциям портала")}
      <div className="role-grid">
        {[
          ["Гость", "Просмотр открытых публикаций", "0 пользователей", "Каталог · статьи"],
          [
            "Автор",
            "Подача рукописей и ответы на замечания",
            `${directory.filter((row) => row[2] === "Автор").length} пользователей`,
            "Профиль · подача · статусы",
          ],
          [
            "Рецензент",
            "Экспертная оценка назначенных работ",
            `${directory.filter((row) => row[2] === "Рецензент").length} пользователей`,
            "Рецензии · рекомендации",
          ],
          [
            "Администратор",
            "Полный доступ к управлению порталом",
            `${directory.filter((row) => row[2] === "Администратор").length} пользователей`,
            "Все разделы · журнал действий",
          ],
        ].map((r, roleIndex) => (
          <article className="admin-panel role-card" key={r[0]}>
            <div>
              <span className="role-mark">{r[0][0]}</span>
              <button onClick={() => setTab("Пользователи")}>Пользователи</button>
            </div>
            <h3>{r[0]}</h3>
            <p>{r[1]}</p>
            <small>{r[2]}</small>
            <div className="permission">
              <Icon name="check" /> {r[3]}
            </div>
          </article>
        ))}
      </div>
    </>
  );

  const filePage = (
    <>
      {title("Файлы", "Рукописи, которые авторы загрузили к статьям")}
      <div className="storage-bar">
        <div>
          <span>Файлов в хранилище: {library.length}</span>
          <b>{library.length}</b>
        </div>
      </div>
      <section className="admin-panel data-panel">
        <div className="data-head file-columns">
          <span>Файл</span>
          <span>Владелец</span>
          <span>Размер</span>
          <span>Загружен</span>
          <span />
        </div>
        {library.map((file) => (
          <div className="data-row file-columns" key={file.id}>
            <div className="file-cell">
              <span className="doc-icon">
                <Icon name="file" />
              </span>
              <b>{file.name}</b>
            </div>
            <span>{file.owner}</span>
            <span>{file.size}</span>
            <span>{file.uploaded}</span>
            <button
              className="row-action danger"
              onClick={() =>
                api
                  .deleteFile(file.id)
                  .then(() => api.files())
                  .then(setLibrary)
                  .catch(() => undefined)
              }
            >
              Удалить
            </button>
          </div>
        ))}
      </section>
    </>
  );
  const pages: Record<string, ReactNode> = {
    Обзор: overview,
    Пользователи: userPage,
    Статьи: articlePage,
    Рецензии: reviewPage,
    Категории: categoryPage,
    Роли: rolePage,
    Файлы: filePage,
  };
  const selectedArticle = records.find((article) => article.id === editor?.id);
  const closeEditor = () => setEditor(null);
  const editorPanel = editor && (
    <div className="admin-modal-backdrop" onMouseDown={closeEditor}>
      <aside className="admin-modal" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span>Панель управления</span>
            <h2>
              {editor.kind === "article" && "Управление статьёй"}
              {editor.kind === "review" && "Управление рецензией"}
              {editor.kind === "user" && "Новый пользователь"}
              {editor.kind === "role" && "Настройка роли"}
            </h2>
          </div>
          <button onClick={closeEditor} aria-label="Закрыть">
            <Icon name="close" />
          </button>
        </div>

        {editor.kind === "article" && selectedArticle && (
          <form
            className="admin-edit-form"
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const status = String(data.get("status"));
              api
                .updateArticle(selectedArticle.id, {
                  title: String(data.get("title")),
                  category: String(data.get("category")),
                  status,
                  comment: String(data.get("comment") || ""),
                })
                .then(() =>
                  setRecords((current) =>
                    current.map((item) =>
                      item.id === selectedArticle.id
                        ? { ...item, title: String(data.get("title")), category: String(data.get("category")), status }
                        : item,
                    ),
                  ),
                )
                .catch(() => undefined);
              setArticleChanges({
                ...articleChanges,
                [selectedArticle.id]: {
                  title: String(data.get("title")),
                  category: String(data.get("category")),
                  status,
                },
              });
              setApproved(
                status === "Опубликована"
                  ? [...new Set([...approved, selectedArticle.id])]
                  : approved.filter((id) => id !== selectedArticle.id),
              );
              closeEditor();
            }}
          >
            <div className="entity-id">
              {selectedArticle.manuscriptCode || `SIGMA–2025–0${174 - records.indexOf(selectedArticle)}`}
            </div>
            <label>
              Название
              <textarea
                name="title"
                defaultValue={articleChanges[selectedArticle.id]?.title || selectedArticle.title}
              />
            </label>
            <label>
              Научное направление
              <select
                name="category"
                defaultValue={
                  articleChanges[selectedArticle.id]?.category || selectedArticle.category
                }
              >
                {categories.map((item) => (
                  <option key={item[1]}>{item[1]}</option>
                ))}
                <option>Материаловедение</option>
              </select>
            </label>
            <label>
              Статус публикации
              <select
                name="status"
                defaultValue={
                  articleChanges[selectedArticle.id]?.status ||
                  (approved.includes(selectedArticle.id) ? "Опубликована" : "На проверке")
                }
              >
                <option>Черновик</option>
                <option>Новая</option>
                <option>На проверке</option>
                <option>Требуются исправления</option>
                <option>Одобрена</option>
                <option>Опубликована</option>
                <option>Отклонена</option>
              </select>
            </label>
            <label>
              Комментарий редактора
              <textarea name="comment" placeholder="Сообщение автору о принятом решении" />
            </label>
            <div className="modal-actions">
              <button
                className="danger-button"
                type="button"
                onClick={() => {
                  api.deleteArticle(selectedArticle.id).catch(() => undefined);
                  setDeletedArticles([...deletedArticles, selectedArticle.id]);
                  setRecords((current) => current.filter((item) => item.id !== selectedArticle.id));
                  closeEditor();
                }}
              >
                Удалить статью
              </button>
              <button className="admin-primary" type="submit">
                Сохранить изменения
              </button>
            </div>
          </form>
        )}

        {editor.kind === "review" && selectedArticle && (
          <form
            className="admin-edit-form"
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const reviewerId = Number(data.get("reviewer"));
              if (!reviewerId) {
                setAssignError("Выберите рецензента из списка.");
                return;
              }
              setAssignError("");
              api
                .assignReview(selectedArticle.id, {
                  reviewerId,
                  deadline: String(data.get("deadline") || ""),
                })
                .then(() => reloadDesk())
                .then(() => closeEditor())
                .catch((reason: Error) => setAssignError(reason.message));
            }}
          >
            <div className="modal-entity">
              <span>Рукопись</span>
              <b>{selectedArticle.title}</b>
              <small>{selectedArticle.author}</small>
            </div>
            <p className="modal-description">
              Здесь назначается только эксперт и срок. Решение «Принять», «Требуются исправления» или «Отклонить» выносит рецензент и отправляет его в эту таблицу.
            </p>
            <label>
              Рецензент
              <select
                name="reviewer"
                defaultValue={String(
                  assignments.find((note) => note.articleId === selectedArticle.id)?.reviewerId || "",
                )}
              >
                <option value="">Выберите рецензента</option>
                {directory
                  .filter((row) => row[2] === "Рецензент" && userIds[row[1]])
                  .map((row) => (
                    <option key={row[1]} value={userIds[row[1]]}>
                      {row[0]}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Срок рецензирования
              <input
                name="deadline"
                type="date"
                defaultValue={
                  assignments.find((note) => note.articleId === selectedArticle.id)?.deadline || ""
                }
              />
            </label>
            {assignments.find((note) => note.articleId === selectedArticle.id && !note.draft && note.decision !== "Ожидается") && (
              <p className="modal-description">
                Рецензент уже отправил решение «{assignments.find((note) => note.articleId === selectedArticle.id)?.decision}».
                {assignments.find((note) => note.articleId === selectedArticle.id)?.comment
                  ? ` ${assignments.find((note) => note.articleId === selectedArticle.id)?.comment}`
                  : ""}
              </p>
            )}
            {assignError && <div className="form-error">{assignError}</div>}
            <div className="modal-actions">
              <button
                className="danger-button"
                type="button"
                onClick={() => {
                  const review = assignments.find((note) => note.articleId === selectedArticle.id);
                  if (!review) {
                    closeEditor();
                    return;
                  }
                  api
                    .revokeReview(review.id)
                    .then(() => reloadDesk())
                    .then(() => closeEditor())
                    .catch((reason: Error) => setAssignError(reason.message));
                }}
              >
                Отозвать назначение
              </button>
              <button className="admin-primary" type="submit">
                Назначить рецензента
              </button>
            </div>
          </form>
        )}

        {editor.kind === "user" && (
          <form
            className="admin-edit-form"
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const name = String(data.get("name"));
              const email = String(data.get("email"));
              const role = String(data.get("role"));
              api
                .createUser({ name, email, role })
                .then(() => api.adminUsers())
                .then((list) => {
                  setDirectory(list.map((item) => [item.name, item.email, item.role, item.activity]));
                  setUserIds(Object.fromEntries(list.map((item) => [item.email, item.id])));
                })
                .catch(() =>
                  setAddedUsers([...addedUsers, [name, email, role, "Новый пользователь"]]),
                );
              closeEditor();
            }}
          >
            <label>
              ФИО
              <input name="name" required placeholder="Имя и фамилия" />
            </label>
            <label>
              Электронная почта
              <input name="email" type="email" required placeholder="name@university.ru" />
            </label>
            <label>
              Роль
              <select name="role">
                <option>Автор</option>
                <option>Рецензент</option>
                <option>Администратор</option>
              </select>
            </label>
            <div className="modal-actions end">
              <button className="admin-primary" type="submit">
                Создать пользователя
              </button>
            </div>
          </form>
        )}

        {editor.kind === "role" && (
          <form
            className="admin-edit-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (editor.id !== undefined) {
                setConfiguredRoles([...new Set([...configuredRoles, editor.id])]);
              }
              closeEditor();
            }}
          >
            <p className="modal-description">
              Выберите разделы и действия, доступные пользователям этой роли.
            </p>
            <div className="permission-list">
              {[
                "Просмотр публикаций",
                "Подача статей",
                "Работа с рецензиями",
                "Управление пользователями",
                "Удаление материалов",
              ].map((permission, index) => (
                <label key={permission}>
                  <input type="checkbox" defaultChecked={index < 3} />
                  <span>
                    <b>{permission}</b>
                    <small>
                      {index < 3 ? "Разрешено по умолчанию" : "Требует расширенных прав"}
                    </small>
                  </span>
                </label>
              ))}
            </div>
            <div className="modal-actions end">
              <button className="admin-primary" type="submit">
                Сохранить права
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  );

  if (user?.role !== "Администратор") {
    return (
      <main className="page-main">
        <div className="page-title">
          <span className="eyebrow">Доступ ограничен</span>
          <h1>Панель доступна администратору</h1>
          <p>Войдите учётной записью администратора, чтобы управлять пользователями и рукописями.</p>
          <button className="primary" onClick={() => navigate("login")}>
            Войти
          </button>
        </div>
      </main>
    );
  }

  return (
    <div className="admin">
      <aside className="admin-sidebar">
        <button className="brand inverse" onClick={() => navigate("home")}>
          <span className="brand-mark">Σ</span>
          <span>
            <strong>СИГМА</strong>
            <small>администрирование</small>
          </span>
        </button>
        <nav>
          {nav.map((n, i) => (
            <button key={n} className={tab === n ? "active" : ""} onClick={() => setTab(n)}>
              <Icon
                name={
                  (["chart", "users", "file", "check", "folder", "users", "folder"] as IconName[])[
                    i
                  ]
                }
              />
              {n}
              {n === "Рецензии" && <span>7</span>}
            </button>
          ))}
        </nav>
        <button className="exit" onClick={() => navigate("home")}>
          <Icon name="arrow" /> Вернуться на сайт
        </button>
      </aside>
      <main className="admin-main">
        <div className="admin-head">
          <div>
            <span>Панель управления</span>
            <h1>{tab}</h1>
          </div>
          <div className="admin-user">
            <div className="avatar">АМ</div>
            <div>
              <b>Алексей Миронов</b>
              <span>Администратор</span>
            </div>
          </div>
        </div>
        {pages[tab]}
      </main>
      {editorPanel}
    </div>
  );
}
function Profile({ navigate }: { navigate: Navigate }) {
  const { user, logout, refreshUser } = usePortal();
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  const [ownArticles, setOwnArticles] = useState<ArticleCard[]>([]);
  const [metrics, setMetrics] = useState({ pubs: 0, citations: 0, h: 0 });
  const [bookmarks, setBookmarks] = useState<ArticleCard[]>([]);
  useEffect(() => {
    if (!user) return;
    api
      .mine()
      .then((page) => setOwnArticles(page.items))
      .catch(() => undefined);
    api
      .author(user.id)
      .then((person) => setMetrics({ pubs: person.pubs, citations: person.citations, h: person.h }))
      .catch(() => undefined);
    api
      .bookmarks()
      .then(setBookmarks)
      .catch(() => undefined);
  }, [user]);
  const shownName = user?.fullName || "Анна Сергеевна Котова";
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) {
      navigate("login");
      return;
    }
    const data = new FormData(event.currentTarget);
    api
      .saveProfile({
        fullName: String(data.get("fullName")),
        degree: String(data.get("degree") || ""),
        position: String(data.get("position") || ""),
        organization: String(data.get("organization") || ""),
        city: String(data.get("city") || ""),
        field: String(data.get("field") || ""),
        bio: String(data.get("bio") || ""),
        interests: String(data.get("interests") || "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      })
      .then((next) => {
        refreshUser(next);
        setEditing(false);
        setMessage("Профиль сохранён");
      })
      .catch((reason: Error) => setMessage(reason.message));
  };
  return (
    <main className="page-main profile-page">
      <div className="profile-hero">
        <div className="large-avatar">АК</div>
        <div>
          <span className="eyebrow">Профиль автора</span>
          <h1>{shownName}</h1>
          <p>
            {user?.degree || "Кандидат биологических наук"} · {user?.organization || "Институт экологии РАН"}
          </p>
          <div className="profile-tags">
            {(user?.interests?.length ? user.interests : ["Экология города", "Климатическая адаптация", "ГИС-анализ"]).map(
              (interest) => (
                <span key={interest}>{interest}</span>
              ),
            )}
          </div>
        </div>
        <button className="outline" onClick={() => (user ? setEditing(!editing) : navigate("login"))}>
          {editing ? "Закрыть" : "Редактировать профиль"}
        </button>
      </div>
      {editing && user && (
        <form className="form-shell" onSubmit={save}>
          <div className="form-section">
            <label>
              ФИО
              <input name="fullName" defaultValue={user.fullName} required />
            </label>
            <div className="two-cols">
              <label>
                Степень
                <input name="degree" defaultValue={user.degree} />
              </label>
              <label>
                Должность
                <input name="position" defaultValue={user.position} />
              </label>
            </div>
            <div className="two-cols">
              <label>
                Организация
                <input name="organization" defaultValue={user.organization} />
              </label>
              <label>
                Город
                <input name="city" defaultValue={user.city} />
              </label>
            </div>
            <label>
              Научные интересы
              <input name="interests" defaultValue={user.interests.join(", ")} />
            </label>
            <label>
              О себе
              <textarea name="bio" defaultValue={user.bio} />
            </label>
            <div className="form-actions">
              <button className="primary">Сохранить профиль</button>
            </div>
          </div>
        </form>
      )}
      {user && (
        <form
          className="form-shell"
          onSubmit={(event) => {
            event.preventDefault();
            api
              .password(currentPassword, nextPassword)
              .then(() => {
                setMessage("Пароль изменён. Войдите снова.");
                setCurrentPassword("");
                setNextPassword("");
                logout().then(() => navigate("login"));
              })
              .catch((reason: Error) => setMessage(reason.message));
          }}
        >
          <div className="form-section">
            <h2>Смена пароля</h2>
            <div className="two-cols">
              <label>
                Текущий пароль
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  required
                />
              </label>
              <label>
                Новый пароль
                <input
                  type="password"
                  value={nextPassword}
                  onChange={(event) => setNextPassword(event.target.value)}
                  minLength={8}
                  required
                />
              </label>
            </div>
            <div className="form-actions">
              <button type="button" className="text-link" onClick={() => logout().then(() => navigate("home"))}>
                Выйти
              </button>
              <button className="primary">Изменить пароль</button>
            </div>
          </div>
        </form>
      )}
      {message && <div className="form-error">{message}</div>}
      <div className="profile-stats">
        <div>
          <b>{metrics.pubs}</b>
          <span>Публикаций</span>
        </div>
        <div>
          <b>{metrics.citations}</b>
          <span>Цитирований</span>
        </div>
        <div>
          <b>{metrics.h}</b>
          <span>Индекс Хирша</span>
        </div>
        <div>
          <b>{ownArticles.filter((item) => item.status && item.status !== "Опубликована").length}</b>
          <span>На проверке</span>
        </div>
      </div>
      <SectionHead title="Мои рукописи" action="Подать новую" onAction={() => navigate("submit")} />
      <div className="article-list">
        {ownArticles.length ? (
          ownArticles.map((a) => (
            <ArticleRow key={a.id} article={a} onOpen={() => navigate("article", String(a.id))} />
          ))
        ) : (
          <div className="empty">
            <b>Рукописей пока нет</b>
            <p>Поданные и опубликованные работы появятся в этом списке.</p>
          </div>
        )}
      </div>
      <SectionHead title="Закладки" />
      <div className="article-list">
        {bookmarks.length ? (
          bookmarks.map((a) => (
            <ArticleRow key={a.id} article={a} onOpen={() => navigate("article", String(a.id))} />
          ))
        ) : (
          <div className="empty">
            <b>Закладок нет</b>
            <p>Кнопка «Сохранить» на странице статьи добавляет её сюда.</p>
          </div>
        )}
      </div>
    </main>
  );
}

const authors = [
  {
    id: 1,
    name: "Елена Викторовна Морозова",
    initials: "ЕМ",
    degree: "Доктор географических наук",
    position: "Ведущий научный сотрудник",
    org: "Институт географии РАН",
    city: "Москва",
    field: "Науки о Земле",
    interests: ["Климатология", "Морской лёд", "Дистанционное зондирование"],
    pubs: 18,
    citations: 412,
    h: 11,
    email: "e.morozova@igras.ru",
    bio: "Изучает климатические изменения в Арктике и разрабатывает региональные модели прогнозирования на основе спутниковых и наземных наблюдений. Руководитель проекта РНФ «Обратные связи в системе „океан — лёд — атмосфера“».",
    articleIds: [1],
  },
  {
    id: 2,
    name: "Алексей Игоревич Воронцов",
    initials: "АВ",
    degree: "Кандидат физико-математических наук",
    position: "Доцент кафедры прикладной математики",
    org: "МФТИ",
    city: "Долгопрудный",
    field: "Компьютерные науки",
    interests: ["Квантовые вычисления", "Оптимизация", "Транспортные сети"],
    pubs: 14,
    citations: 286,
    h: 9,
    email: "a.vorontsov@phystech.edu",
    bio: "Занимается вариационными квантовыми алгоритмами и их применением к комбинаторным задачам логистики. Преподаёт курс «Квантовая информатика».",
    articleIds: [2],
  },
  {
    id: 3,
    name: "Мария Константиновна Ли",
    initials: "МЛ",
    degree: "Кандидат технических наук",
    position: "Научный сотрудник",
    org: "Университет ИТМО",
    city: "Санкт-Петербург",
    field: "Компьютерные науки",
    interests: ["Машинное обучение", "Графовые алгоритмы"],
    pubs: 9,
    citations: 154,
    h: 6,
    email: "m.li@itmo.ru",
    bio: "Исследует графовые нейронные сети и методы прогнозирования нагрузки в транспортных и энергетических системах.",
    articleIds: [2],
  },
  {
    id: 4,
    name: "Тимур Рустамович Сафиуллин",
    initials: "ТС",
    degree: "Кандидат химических наук",
    position: "Старший научный сотрудник",
    org: "Казанский федеральный университет",
    city: "Казань",
    field: "Материаловедение",
    interests: ["Полимеры", "Наноматериалы", "Зелёная химия"],
    pubs: 11,
    citations: 198,
    h: 7,
    email: "t.safiullin@kpfu.ru",
    bio: "Разрабатывает биоразлагаемые композиционные материалы на основе возобновляемого растительного сырья.",
    articleIds: [3],
  },
  {
    id: 5,
    name: "Дарья Сергеевна Орлова",
    initials: "ДО",
    degree: "Кандидат исторических наук",
    position: "Научный сотрудник",
    org: "Институт археологии РАН",
    city: "Москва",
    field: "Гуманитарные науки",
    interests: ["Цифровая археология", "ГИС", "Историческая урбанистика"],
    pubs: 7,
    citations: 64,
    h: 4,
    email: "d.orlova@archaeolog.ru",
    bio: "Применяет методы пространственного моделирования и георадарной съёмки для реконструкции средневековых городов Поволжья.",
    articleIds: [4],
  },
  {
    id: 6,
    name: "Анна Сергеевна Котова",
    initials: "АК",
    degree: "Кандидат биологических наук",
    position: "Научный сотрудник",
    org: "Институт экологии РАН",
    city: "Москва",
    field: "Биология и медицина",
    interests: ["Экология города", "Климатическая адаптация", "ГИС-анализ"],
    pubs: 12,
    citations: 327,
    h: 8,
    email: "anna.kotova@example.ru",
    bio: "Изучает влияние городской застройки и зелёной инфраструктуры на локальный климат и биоразнообразие мегаполисов.",
    articleIds: [],
  },
  {
    id: 7,
    name: "Ирина Павловна Волкова",
    initials: "ИВ",
    degree: "Доктор медицинских наук",
    position: "Профессор кафедры нормальной физиологии",
    org: "Сеченовский университет",
    city: "Москва",
    field: "Биология и медицина",
    interests: ["Нейрофизиология", "Клинические исследования"],
    pubs: 31,
    citations: 904,
    h: 17,
    email: "i.volkova@sechenov.ru",
    bio: "Специалист в области нейрофизиологии сна. Входит в пул рецензентов портала по направлению «Биология и медицина».",
    articleIds: [],
  },
  {
    id: 8,
    name: "Павел Андреевич Никитин",
    initials: "ПН",
    degree: "Кандидат социологических наук",
    position: "Доцент департамента социологии",
    org: "НИУ ВШЭ",
    city: "Москва",
    field: "Социальные науки",
    interests: ["Цифровое неравенство", "Социология образования"],
    pubs: 10,
    citations: 141,
    h: 6,
    email: "p.nikitin@hse.ru",
    bio: "Исследует доступность цифровых образовательных сервисов в малых городах и сельских территориях.",
    articleIds: [],
  },
];
type Author = (typeof authors)[number];

function AuthorsPage({ openAuthor }: { openAuthor: (id: number) => void }) {
  const [query, setQuery] = useState("");
  const [field, setField] = useState("Все направления");
  const [sort, setSort] = useState("pubs");
  const [people, setPeople] = useState(authors);
  useEffect(() => {
    api
      .authors()
      .then((list) => {
        if (list.length) setPeople(list);
      })
      .catch(() => undefined);
  }, []);
  const fields = [...new Set(people.map((a) => a.field).filter(Boolean))];
  const list = people
    .filter((a) => field === "Все направления" || a.field === field)
    .filter((a) =>
      `${a.name} ${a.org} ${a.interests.join(" ")}`.toLowerCase().includes(query.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name, "ru")
        : sort === "h"
          ? b.h - a.h
          : b.pubs - a.pubs,
    );

  return (
    <main className="page-main">
      <div className="page-title">
        <span className="eyebrow">Исследователи портала</span>
        <h1>Авторы</h1>
        <p>{people.length} зарегистрированных авторов</p>
      </div>
      <div className="authors-toolbar">
        <div className="search-field">
          <Icon name="search" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ФИО, организация или научный интерес"
            aria-label="Поиск авторов"
          />
        </div>
        <select value={field} onChange={(e) => setField(e.target.value)} aria-label="Направление">
          <option>Все направления</option>
          {fields.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Сортировка">
          <option value="pubs">По числу публикаций</option>
          <option value="h">По индексу Хирша</option>
          <option value="name">По алфавиту</option>
        </select>
      </div>
      <div className="results-caption">
        <span>
          Показано: <b>{list.length}</b>
        </span>
        <span>Публикаций · Индекс Хирша</span>
      </div>
      <div className="authors-list">
        {list.length ? (
          list.map((a) => (
            <button className="author-row" key={a.id} onClick={() => openAuthor(a.id)}>
              <span className="author-avatar">{a.initials}</span>
              <span className="author-main">
                <b>{a.name}</b>
                <small>
                  {a.degree} · {a.org}, {a.city}
                </small>
              </span>
              <span className="author-interests">
                <em>{a.field}</em>
                {a.interests.join(", ")}
              </span>
              <span className="author-numbers">
                <b>{a.pubs}</b>
                <i />
                <b>{a.h}</b>
              </span>
              <span className="round-arrow">
                <Icon name="arrow" />
              </span>
            </button>
          ))
        ) : (
          <div className="empty">
            <b>Авторы не найдены</b>
            <p>Измените запрос или выберите другое направление.</p>
          </div>
        )}
      </div>
    </main>
  );
}

function AuthorPage({ author, navigate }: { author: Author; navigate: Navigate }) {
  const [copied, setCopied] = useState(false);
  const [own, setOwn] = useState<ArticleCard[]>([]);
  useEffect(() => {
    api
      .authorArticles(author.id)
      .then(setOwn)
      .catch(() => setOwn([]));
  }, [author.id]);
  return (
    <main className="page-main profile-page">
      <div className="breadcrumbs">
        <button onClick={() => navigate("authors")}>Авторы</button>
        <span>/</span>
        <span>{author.name}</span>
      </div>
      <div className="profile-hero">
        <div className="large-avatar">{author.initials}</div>
        <div>
          <span className="eyebrow">{author.field}</span>
          <h1>{author.name}</h1>
          <p>
            {author.degree} · {author.position}
          </p>
          <div className="profile-tags">
            {author.interests.map((i) => (
              <span key={i}>{i}</span>
            ))}
          </div>
        </div>
        <a className="outline author-contact" href={`mailto:${author.email}`}>
          Написать автору
        </a>
      </div>
      <div className="profile-stats">
        <div>
          <b>{author.pubs}</b>
          <span>Публикаций</span>
        </div>
        <div>
          <b>{author.citations}</b>
          <span>Цитирований</span>
        </div>
        <div>
          <b>{author.h}</b>
          <span>Индекс Хирша</span>
        </div>
        <div>
          <b>{own.length}</b>
          <span>На портале</span>
        </div>
      </div>
      <div className="author-layout">
        <section>
          <SectionHead title="Публикации на портале" />
          <div className="article-list">
            {own.length ? (
              own.map((a) => (
                <ArticleRow key={a.id} article={a} onOpen={() => navigate("article", String(a.id))} />
              ))
            ) : (
              <div className="empty">
                <b>Пока нет опубликованных статей</b>
                <p>Работы автора появятся здесь после завершения рецензирования.</p>
              </div>
            )}
          </div>
        </section>
        <aside className="author-aside">
          <h3>Об авторе</h3>
          <p>{author.bio}</p>
          <dl>
            <dt>Место работы</dt>
            <dd>
              {author.org}, {author.city}
            </dd>
            <dt>Должность</dt>
            <dd>{author.position}</dd>
            <dt>Электронная почта</dt>
            <dd>
              <button
                className="copy-email"
                onClick={() => {
                  navigator.clipboard?.writeText(author.email);
                  setCopied(true);
                }}
              >
                {author.email}
                <small>{copied ? "Скопировано" : "Копировать"}</small>
              </button>
            </dd>
          </dl>
        </aside>
      </div>
    </main>
  );
}

const aboutSections = [
  ["about-portal", "О портале"],
  ["goals", "Цели и задачи"],
  ["rules", "Правила публикации"],
  ["format", "Требования к оформлению"],
  ["contacts", "Контакты"],
];

function AboutPage({ anchor, navigate }: { anchor?: string; navigate: Navigate }) {
  const [active, setActive] = useState(anchor || "about-portal");
  const [form, setForm] = useState({
    name: "",
    email: "",
    topic: "Публикация статьи",
    message: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);

  const scrollTo = (id: string) => {
    setActive(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  useEffect(() => {
    if (anchor) document.getElementById(anchor)?.scrollIntoView({ block: "start" });
  }, [anchor]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = "Укажите имя";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = "Проверьте адрес почты";
    if (form.message.trim().length < 20)
      next.message = "Сообщение должно быть не короче 20 символов";
    setErrors(next);
    if (Object.keys(next).length) return;
    api
      .contact(form)
      .then(() => setSent(true))
      .catch((reason: Error) => setErrors({ message: reason.message }));
  };

  const downloadTemplate = () => {
    const text = [
      "ШАБЛОН ОФОРМЛЕНИЯ СТАТЬИ — НАУЧНЫЙ ПОРТАЛ «СИГМА»",
      "",
      "УДК",
      "Название статьи",
      "Фамилия И. О. авторов, организация, город, e-mail",
      "Аннотация (150–250 слов)",
      "Ключевые слова (5–8)",
      "",
      "1. Введение",
      "2. Материалы и методы",
      "3. Результаты",
      "4. Обсуждение",
      "5. Заключение",
      "",
      "Литература (ГОСТ Р 7.0.5–2008, не менее 15 источников)",
    ].join("\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "sigma-shablon-stati.txt";
    link.click();
    URL.revokeObjectURL(url);
  };

  const field = (key: "name" | "email", label: string, type = "text") => (
    <label className={errors[key] ? "invalid" : ""}>
      {label}
      <input
        type={type}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
      {errors[key] && <small>{errors[key]}</small>}
    </label>
  );

  return (
    <main className="about-page">
      <header className="about-hero" id="about-portal">
        <span className="eyebrow">О портале</span>
        <h1>«Сигма» — открытая площадка для рецензируемых научных публикаций</h1>
        <div className="about-lead">
          <p>
            Портал объединяет авторов, рецензентов и редакцию в едином рабочем пространстве: от
            подачи рукописи до присвоения DOI и публикации в открытом доступе. Все материалы
            проходят двойное слепое рецензирование.
          </p>
          <dl className="about-facts">
            <div>
              <dt>2 116</dt>
              <dd>публикаций</dd>
            </div>
            <div>
              <dt>842</dt>
              <dd>рецензента</dd>
            </div>
            <div>
              <dt>18 дней</dt>
              <dd>средний срок проверки</dd>
            </div>
            <div>
              <dt>с 2019</dt>
              <dd>года работы</dd>
            </div>
          </dl>
        </div>
      </header>

      <div className="about-layout">
        <nav className="about-nav" aria-label="Разделы страницы">
          {aboutSections.map(([id, label]) => (
            <button key={id} className={active === id ? "active" : ""} onClick={() => scrollTo(id)}>
              {label}
            </button>
          ))}
        </nav>

        <div className="about-content">
          <section id="goals">
            <h2>Цели и задачи</h2>
            <ol className="goal-list">
              <li>
                <b>Открытый доступ к знаниям</b>
                <p>Все опубликованные статьи доступны бесплатно и без регистрации.</p>
              </li>
              <li>
                <b>Прозрачное рецензирование</b>
                <p>Автор видит каждый этап проверки, сроки и замечания экспертов.</p>
              </li>
              <li>
                <b>Поддержка молодых учёных</b>
                <p>Аспиранты и студенты публикуются на тех же условиях, что и признанные авторы.</p>
              </li>
              <li>
                <b>Академическая честность</b>
                <p>Каждая рукопись проходит проверку на заимствования и соблюдение этики.</p>
              </li>
            </ol>
          </section>

          <section id="rules">
            <h2>Правила публикации</h2>
            <ul className="rule-list">
              <li>
                Рукопись ранее не публиковалась и не находится на рассмотрении в другом издании.
              </li>
              <li>Оригинальность текста по системе «Антиплагиат» — не менее 80%.</li>
              <li>Все соавторы согласны с подачей и указаны в метаданных статьи.</li>
              <li>
                Рецензирование двойное слепое: в загружаемом файле не должно быть имён авторов.
              </li>
              <li>
                На ответ по замечаниям рецензента отводится 14 дней, допускается до 3 итераций.
              </li>
              <li>
                Публикация бесплатна для авторов, статья получает DOI в течение 5 рабочих дней.
              </li>
            </ul>
          </section>

          <section id="format">
            <div className="section-row">
              <h2>Требования к оформлению</h2>
              <button className="outline" onClick={downloadTemplate}>
                <Icon name="download" /> Скачать шаблон
              </button>
            </div>
            <table className="format-table">
              <tbody>
                {[
                  ["Объём", "20 000–40 000 знаков с пробелами, включая список литературы"],
                  ["Формат файла", "DOCX или PDF, не более 30 МБ"],
                  ["Текст", "Times New Roman 14 пт, интервал 1,5, поля 2 см"],
                  ["Аннотация", "150–250 слов на русском и английском языках"],
                  ["Ключевые слова", "От 5 до 8 слов или словосочетаний"],
                  ["Структура", "Введение, методы, результаты, обсуждение, заключение"],
                  ["Иллюстрации", "Отдельными файлами, не менее 300 dpi, с подписями"],
                  ["Литература", "По ГОСТ Р 7.0.5–2008, не менее 15 источников"],
                ].map(([k, v]) => (
                  <tr key={k}>
                    <th>{k}</th>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section id="contacts" className="contacts-section">
            <h2>Контакты</h2>
            <div className="contacts-grid">
              <dl className="contact-list">
                <dt>Редакция</dt>
                <dd>
                  <a href="mailto:editor@sigma-science.ru">editor@sigma-science.ru</a>
                </dd>
                <dt>Техническая поддержка</dt>
                <dd>
                  <a href="mailto:support@sigma-science.ru">support@sigma-science.ru</a>
                </dd>
                <dt>Телефон</dt>
                <dd>
                  <a href="tel:+74951182401">+7 495 118-24-01</a>
                </dd>
                <dt>Адрес</dt>
                <dd>119991, Москва, Ленинский проспект, 32А, офис 514</dd>
                <dt>Часы работы</dt>
                <dd>Пн–Пт, 10:00–18:00 (МСК)</dd>
              </dl>

              {sent ? (
                <div className="contact-sent">
                  <span className="success-mark">
                    <Icon name="check" size={26} />
                  </span>
                  <b>Сообщение отправлено</b>
                  <p>Ответим на {form.email} в течение одного рабочего дня.</p>
                  <button
                    className="text-link"
                    onClick={() => {
                      setSent(false);
                      setForm({ ...form, message: "" });
                    }}
                  >
                    Написать ещё
                  </button>
                </div>
              ) : (
                <form className="contact-form" onSubmit={submit} noValidate>
                  <h3>Написать в редакцию</h3>
                  <div className="two-cols">
                    {field("name", "Имя")}
                    {field("email", "Электронная почта", "email")}
                  </div>
                  <label>
                    Тема обращения
                    <select
                      value={form.topic}
                      onChange={(e) => setForm({ ...form, topic: e.target.value })}
                    >
                      <option>Публикация статьи</option>
                      <option>Рецензирование</option>
                      <option>Технический вопрос</option>
                      <option>Сотрудничество</option>
                    </select>
                  </label>
                  <label className={errors.message ? "invalid" : ""}>
                    Сообщение
                    <textarea
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                    />
                    {errors.message && <small>{errors.message}</small>}
                  </label>
                  <div className="contact-actions">
                    <span>
                      Хотите опубликоваться?{" "}
                      <button type="button" onClick={() => navigate("submit")}>
                        Подайте статью
                      </button>
                    </span>
                    <button className="primary" type="submit">
                      Отправить <Icon name="arrow" />
                    </button>
                  </div>
                </form>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

function Footer({ navigate }: { navigate: Navigate }) {
  return (
    <footer>
      <div className="footer-brand">
        <span className="brand-mark">Σ</span>
        <div>
          <b>СИГМА</b>
          <p>Независимая площадка для открытой науки и доказательного знания.</p>
        </div>
      </div>
      <div>
        <b>Портал</b>
        <button onClick={() => navigate("catalog")}>Публикации</button>
        <button onClick={() => navigate("authors")}>Авторы</button>
        <button onClick={() => navigate("about")}>О портале</button>
        <button onClick={() => navigate("about", "contacts")}>Контакты</button>
      </div>
      <div>
        <b>Авторам</b>
        <button onClick={() => navigate("submit")}>Подать статью</button>
        <button onClick={() => navigate("about", "format")}>Правила оформления</button>
        <button onClick={() => navigate("reviews")}>Рецензирование</button>
      </div>
      <div className="footer-contact">
        <b>Редакция</b>
        <a href="mailto:editor@sigma-science.ru">editor@sigma-science.ru</a>
        <span>+7 495 118-24-01</span>
      </div>
      <div className="copyright">
        © 2025 Научный портал «Сигма» <span>Политика публикационной этики</span>
      </div>
    </footer>
  );
}

function LoginPage({ navigate }: { navigate: Navigate }) {
  const { login, register } = usePortal();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    const email = String(data.get("email"));
    const password = String(data.get("password"));
    const name = String(data.get("name") || "");
    const action = mode === "login" ? login(email, password) : register(name, email, password);
    action
      .then(() => navigate("profile"))
      .catch((reason: Error) => setError(reason.message))
      .finally(() => setPending(false));
  };
  return (
    <main className="page-main submit-page">
      <div className="page-title">
        <span className="eyebrow">{mode === "login" ? "Вход" : "Регистрация"}</span>
        <h1>{mode === "login" ? "Вход в портал" : "Регистрация автора"}</h1>
        <p>Пароль хранится только в виде криптографического хеша.</p>
      </div>
      <form className="form-shell" onSubmit={submit}>
        <div className="form-section">
          {mode === "register" && (
            <label>
              ФИО <em>*</em>
              <input name="name" required placeholder="Имя и фамилия" />
            </label>
          )}
          <label>
            Электронная почта <em>*</em>
            <input name="email" type="email" required placeholder="name@university.ru" />
          </label>
          <label>
            Пароль <em>*</em>
            <input name="password" type="password" required minLength={8} placeholder="Не короче 8 символов" />
          </label>
          {error && <div className="form-error">{error}</div>}
          <div className="form-actions">
            <button
              type="button"
              className="text-link"
              onClick={() => setMode(mode === "login" ? "register" : "login")}
            >
              {mode === "login" ? "Создать аккаунт" : "У меня уже есть аккаунт"}
            </button>
            <button className="primary" disabled={pending}>
              {mode === "login" ? "Войти" : "Зарегистрироваться"}
            </button>
          </div>
        </div>
      </form>
    </main>
  );
}

function EventCard({
  event,
  saved,
  onSave,
}: {
  event: ScienceEvent;
  saved: boolean;
  onSave: () => void;
}) {
  return (
    <article className="time-card">
      <div className="time-date">
        <b>{event.iso.slice(0, 4)}</b>
        <span>{event.date}</span>
      </div>
      <div>
        <span className="category">{event.category}</span>
        <h2>{event.title}</h2>
        <p>{event.description}</p>
        {event.scientists.length > 0 && (
          <ul>
            {event.scientists.map((person) => (
              <li key={person.name}>
                <b>{person.name}.</b> {person.biography}
              </li>
            ))}
          </ul>
        )}
        <div className="time-actions">
          {event.sourceUrl && (
            <a href={event.sourceUrl} target="_blank" rel="noreferrer">
              Источник
            </a>
          )}
          <button type="button" className="outline" onClick={onSave}>
            {saved ? "В коллекции" : "В коллекцию"}
          </button>
        </div>
      </div>
    </article>
  );
}

function TimeMachine({ navigate }: { navigate: Navigate }) {
  const { user } = usePortal();
  const [categories, setCategories] = useState<{ slug: string; name: string; count: number }[]>([]);
  const [category, setCategory] = useState("");
  const [date, setDate] = useState("1961-04-12");
  const [year, setYear] = useState("1961");
  const [events, setEvents] = useState<ScienceEvent[]>([]);
  const [note, setNote] = useState("");
  const [history, setHistory] = useState<ScienceEvent[]>([]);
  const [favorites, setFavorites] = useState<ScienceEvent[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api
      .timeCategories()
      .then(setCategories)
      .catch(() => undefined);
    if (!user) return;
    api
      .timeFavorites()
      .then(setFavorites)
      .catch(() => undefined);
  }, [user]);
  const remember = (list: ScienceEvent[]) => {
    setEvents(list);
    setHistory((current) => {
      const next = [...list, ...current.filter((item) => !list.some((event) => event.id === item.id))];
      return next.slice(0, 8);
    });
  };
  const travel = () => {
    setError("");
    api
      .timeRandom(category)
      .then((event) => {
        setNote(category ? `Случайное событие в категории «${category}».` : "Случайная дата из базы событий.");
        remember([event]);
      })
      .catch((reason: Error) => setError(reason.message));
  };
  const byDate = () => {
    setError("");
    api
      .timeDate(date)
      .then((page) => {
        setNote(
          page.exact
            ? `События за ${date}.`
            : `На ${date} записей нет. Показано ближайшее событие, ${page.items[0]?.date}.`,
        );
        remember(page.items);
      })
      .catch((reason: Error) => setError(reason.message));
  };
  const timeline = () => {
    setError("");
    api
      .timeTimeline(Number(year))
      .then((page) => {
        setNote(page.items.length ? `Лента ${page.year} года.` : `В ${page.year} году в базе пока нет событий.`);
        remember(page.items);
      })
      .catch((reason: Error) => setError(reason.message));
  };
  const save = (event: ScienceEvent) => {
    if (!user) {
      navigate("login");
      return;
    }
    api
      .toggleTimeFavorite(event.id)
      .then((result) => {
        setFavorites((current) =>
          result.saved ? [event, ...current.filter((item) => item.id !== event.id)] : current.filter((item) => item.id !== event.id),
        );
      })
      .catch((reason: Error) => setError(reason.message));
  };
  return (
    <main className="page-main">
      <div className="page-title">
        <span className="eyebrow">История науки</span>
        <h1>Научная машина времени</h1>
        <p>
          Кнопка выбирает событие из базы: открытие, эксперимент или дату из жизни учёного. Пустая
          карточка не показывается — если на выбранный день ничего нет, портал берёт ближайшую запись.
        </p>
      </div>
      <div className="time-controls">
        <button className="primary" onClick={travel}>
          Переместиться во времени
        </button>
        <label>
          Категория
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">Все категории</option>
            {categories.map((item) => (
              <option key={item.slug} value={item.name}>
                {item.name} · {item.count}
              </option>
            ))}
          </select>
        </label>
        <label>
          Дата
          <input type="date" value={date} min="1500-01-01" max="2026-12-31" onChange={(event) => setDate(event.target.value)} />
        </label>
        <button className="outline" onClick={byDate}>
          Отправиться в эту дату
        </button>
        <label>
          Год ленты
          <input value={year} onChange={(event) => setYear(event.target.value)} inputMode="numeric" />
        </label>
        <button className="outline" onClick={timeline}>
          Лента года
        </button>
      </div>
      {error && <div className="form-error">{error}</div>}
      {note && <p className="time-note">{note}</p>}
      <div className="time-list">
        {events.map((event) => (
          <EventCard
            key={event.id}
            event={event}
            saved={favorites.some((item) => item.id === event.id)}
            onSave={() => save(event)}
          />
        ))}
      </div>
      {history.length > 0 && (
        <section className="time-side">
          <h2>История путешествий</h2>
          {history.map((event) => (
            <button key={event.id} onClick={() => remember([event])}>
              <b>{event.iso}</b> {event.title}
            </button>
          ))}
        </section>
      )}
      <section className="time-side">
        <h2>Коллекция открытий</h2>
        {user ? (
          favorites.length ? (
            favorites.map((event) => (
              <button key={event.id} onClick={() => remember([event])}>
                <b>{event.date}</b> {event.title}
              </button>
            ))
          ) : (
            <p>Сохранённые события появятся здесь.</p>
          )
        ) : (
          <p>Войдите, чтобы собирать коллекцию.</p>
        )}
      </section>
    </main>
  );
}

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [anchor, setAnchor] = useState<string>();
  const [authorId, setAuthorId] = useState(3);
  const [authorList, setAuthorList] = useState<AuthorCard[]>(authors);
  useEffect(() => {
    api
      .authors()
      .then((list) => {
        if (list.length) setAuthorList(list);
      })
      .catch(() => undefined);
  }, []);
  const navigate: Navigate = (p, nextAnchor) => {
    setPage(p);
    setAnchor(nextAnchor);
    if (!nextAnchor) window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const openAuthor = (id: number) => {
    setAuthorId(id);
    navigate("author");
  };
  const author = authorList.find((item) => item.id === authorId) ?? authorList[0];
  const articleId = Number(anchor) || 1;
  if (page === "admin") return <Admin navigate={navigate} />;
  return (
    <div>
      <Header page={page} navigate={navigate} />
      {page === "home" && <Home navigate={navigate} />}{" "}
      {page === "catalog" && <Catalog navigate={navigate} />}{" "}
      {page === "article" && (
        <ArticlePage navigate={navigate} openAuthor={openAuthor} articleId={articleId} />
      )}{" "}
      {page === "submit" && <SubmitPage navigate={navigate} />} {page === "reviews" && <Reviews navigate={navigate} />}{" "}
      {page === "login" && <LoginPage navigate={navigate} />}{" "}
      {page === "profile" && <Profile navigate={navigate} />}
      {page === "authors" && <AuthorsPage openAuthor={openAuthor} />}
      {page === "author" && <AuthorPage author={author} navigate={navigate} />}
      {page === "about" && <AboutPage key={anchor} anchor={anchor} navigate={navigate} />}
      {page === "time" && <TimeMachine navigate={navigate} />}
      <Footer navigate={navigate} />
      <button
        className="admin-access"
        onClick={() => navigate("admin")}
        title="Панель администратора"
      >
        <Icon name="chart" />
      </button>
    </div>
  );
}

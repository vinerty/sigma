export type ArticleCard = {
  id: number;
  title: string;
  author: string;
  category: string;
  date: string;
  reads?: string;
  citations?: number;
  organization?: string;
  abstract: string;
  status?: string;
  manuscriptCode?: string;
  keywords?: string[];
  body?: string;
  doi?: string;
  fileName?: string;
  publicationType?: string;
};

export type SessionUser = {
  id: number;
  email: string;
  fullName: string;
  shortName: string;
  role: string;
  initials: string;
  degree: string;
  position: string;
  organization: string;
  city: string;
  field: string;
  bio: string;
  interests: string[];
};

export type AuthorCard = {
  id: number;
  name: string;
  initials: string;
  degree: string;
  position: string;
  org: string;
  city: string;
  field: string;
  interests: string[];
  pubs: number;
  citations: number;
  h: number;
  email: string;
  bio: string;
  articleIds: number[];
};

export type ScienceEvent = {
  id: number;
  title: string;
  description: string;
  date: string;
  iso: string;
  category: string;
  scientists: { name: string; biography: string }[];
  imageUrl: string;
  sourceUrl: string;
  exact: boolean;
};

export type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: string;
  activity: string;
  blocked: boolean;
};

const tokenKey = "sigma-access";

export function accessToken() {
  return sessionStorage.getItem(tokenKey) || "";
}

export function saveToken(token: string) {
  if (token) sessionStorage.setItem(tokenKey, token);
  else sessionStorage.removeItem(tokenKey);
}

async function parse<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body?.error?.message || "Запрос не выполнен");
  }
  return body.data as T;
}

export async function request<T>(path: string, options: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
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
    saveToken("");
  }
  return parse<T>(response);
}

export const api = {
  articles(params: Record<string, string | number | undefined>) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") query.set(key, String(value));
    });
    return request<{ items: ArticleCard[]; total: number; page: number; pageSize: number }>(
      `/api/articles?${query.toString()}`,
    );
  },
  article(id: number) {
    return request<ArticleCard>(`/api/articles/${id}`);
  },
  mine() {
    return request<{ items: ArticleCard[]; total: number }>("/api/articles?mine=1&pageSize=50");
  },
  authors() {
    return request<AuthorCard[]>("/api/authors");
  },
  author(id: number) {
    return request<AuthorCard>(`/api/authors/${id}`);
  },
  authorArticles(id: number) {
    return request<ArticleCard[]>(`/api/authors/${id}/articles`);
  },
  bookmark(id: number) {
    return request<{ saved: boolean }>(`/api/articles/${id}/bookmark`, { method: "POST" });
  },
  bookmarks() {
    return request<ArticleCard[]>("/api/bookmarks");
  },
  contact(body: { name: string; email: string; topic: string; message: string }) {
    return request<{ ok: boolean }>("/api/messages", { method: "POST", body: JSON.stringify(body) });
  },
  audit() {
    return request<{ time: string; action: string; details: string; actor: string }[]>("/api/admin/audit");
  },
  files() {
    return request<{ id: number; name: string; owner: string; size: string; uploaded: string }[]>("/api/admin/files");
  },
  deleteFile(id: number) {
    return request(`/api/admin/files/${id}`, { method: "DELETE" });
  },
  timeRandom(category = "") {
    return request<ScienceEvent>(`/api/time-machine/random?category=${encodeURIComponent(category)}`);
  },
  timeDate(date: string) {
    return request<{ items: ScienceEvent[]; exact: boolean; requested: string }>(
      `/api/time-machine/date?date=${encodeURIComponent(date)}`,
    );
  },
  timeTimeline(year: number) {
    return request<{ year: number; items: ScienceEvent[] }>(`/api/time-machine/timeline?year=${year}`);
  },
  timeCategories() {
    return request<{ slug: string; name: string; count: number }[]>("/api/time-machine/categories");
  },
  timeFavorites() {
    return request<ScienceEvent[]>("/api/time-machine/favorites");
  },
  toggleTimeFavorite(id: number) {
    return request<{ saved: boolean }>("/api/time-machine/favorites", {
      method: "POST",
      body: JSON.stringify({ id }),
    });
  },
  categories() {
    return request<{ code: string; name: string; label: string }[]>("/api/categories");
  },
  login(email: string, password: string) {
    return request<{ accessToken: string; user: SessionUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },
  register(fullName: string, email: string, password: string) {
    return request<{ accessToken: string; user: SessionUser }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ fullName, email, password }),
    });
  },
  me() {
    return request<SessionUser>("/api/auth/me");
  },
  logout() {
    return request<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
  },
  password(current: string, next: string) {
    return request<{ ok: boolean }>("/api/auth/password", {
      method: "PUT",
      body: JSON.stringify({ current, next }),
    });
  },
  saveProfile(body: Partial<SessionUser> & { fullName: string }) {
    return request<SessionUser>("/api/authors/me", { method: "PUT", body: JSON.stringify(body) });
  },
  createArticle(body: unknown) {
    return request<{ id: number; manuscriptCode: string; status: string }>("/api/articles", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },
  submitArticle(id: number) {
    return request<{ id: number; status: string }>(`/api/articles/${id}/submit`, { method: "POST" });
  },
  upload(id: number, file: File) {
    const data = new FormData();
    data.append("file", file);
    return request<{ fileName: string }>(`/api/articles/${id}/file`, { method: "POST", body: data });
  },
  notifications() {
    return request<{ id: number; title: string; text: string; target: string; read: boolean; time: string }[]>(
      "/api/notifications",
    );
  },
  readNotifications() {
    return request<{ ok: boolean }>("/api/notifications/read", { method: "POST" });
  },
  reviews() {
    return request<
      {
        id: number;
        articleId: number;
        title: string;
        manuscriptCode: string;
        decision: string;
        comment: string;
        draft: boolean;
        score: number;
        deadline: string;
        reviewer: string;
        reviewerId: number;
        articleStatus: string;
      }[]
    >("/api/reviews");
  },
  saveReview(id: number, body: unknown) {
    return request(`/api/reviews/${id}`, { method: "PUT", body: JSON.stringify(body) });
  },
  adminUsers() {
    return request<AdminUser[]>("/api/admin/users");
  },
  adminArticles() {
    return request<ArticleCard[]>("/api/admin/articles");
  },
  setRole(id: number, role: string) {
    return request(`/api/admin/users/${id}/role`, { method: "PUT", body: JSON.stringify({ role }) });
  },
  setBlocked(id: number, blocked: boolean) {
    return request(`/api/admin/users/${id}/status`, { method: "PUT", body: JSON.stringify({ blocked }) });
  },
  createUser(body: unknown) {
    return request(`/api/admin/users`, { method: "POST", body: JSON.stringify(body) });
  },
  updateArticle(id: number, body: unknown) {
    return request(`/api/admin/articles/${id}`, { method: "PUT", body: JSON.stringify(body) });
  },
  deleteArticle(id: number) {
    return request(`/api/admin/articles/${id}`, { method: "DELETE" });
  },
  assignReview(articleId: number, body: unknown) {
    return request(`/api/admin/articles/${articleId}/reviews`, { method: "POST", body: JSON.stringify(body) });
  },
  revokeReview(id: number) {
    return request(`/api/admin/reviews/${id}`, { method: "DELETE" });
  },
  addCategory(name: string) {
    return request(`/api/admin/categories`, { method: "POST", body: JSON.stringify({ name }) });
  },
  dashboard() {
    return request<{ published: number; reviewing: number; users: number; waiting: number }>("/api/admin/dashboard");
  },
};

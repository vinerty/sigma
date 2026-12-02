import { ReactNode, createContext, useContext, useEffect, useMemo, useState } from "react";
import { api, saveToken, SessionUser } from "./api";

type Portal = {
  user: SessionUser | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: (user: SessionUser) => void;
};

const Context = createContext<Portal | null>(null);

export function PortalProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    api
      .me()
      .then(setUser)
      .catch(() => setUser(null));
  }, []);

  const value = useMemo<Portal>(
    () => ({
      user,
      async login(email, password) {
        const result = await api.login(email, password);
        saveToken(result.accessToken);
        setUser(result.user);
      },
      async register(name, email, password) {
        const result = await api.register(name, email, password);
        saveToken(result.accessToken);
        setUser(result.user);
      },
      async logout() {
        await api.logout().catch(() => undefined);
        saveToken("");
        setUser(null);
      },
      refreshUser(next) {
        setUser(next);
      },
    }),
    [user],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function usePortal() {
  const value = useContext(Context);
  if (!value) throw new Error("PortalProvider is missing");
  return value;
}

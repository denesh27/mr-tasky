import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api, ensureCsrfToken, setCsrfToken } from "../lib/api";
import type { User, UserRole } from "../types/models";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  demoLoginEnabled: boolean;
  login: (payload: {
    email: string;
    password: string;
    rememberMe?: boolean;
  }) => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: "user" | "provider";
  }) => Promise<User>;
  demoLogin: (role: UserRole) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
  setUserDirect: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [demoLoginEnabled, setDemoLoginEnabled] = useState(true);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    try {
      const res = await api.get<User>("/api/auth/me");
      setUser(res.data);
      return res.data;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      try {
        const [healthRes] = await Promise.allSettled([
          api.get<{ demoLoginEnabled?: boolean }>("/api/health"),
          ensureCsrfToken(false),
        ]);
        if (
          active &&
          healthRes.status === "fulfilled" &&
          typeof healthRes.value.data.demoLoginEnabled === "boolean"
        ) {
          setDemoLoginEnabled(healthRes.value.data.demoLoginEnabled);
        }
        await refreshUser();
      } finally {
        if (active) setLoading(false);
      }
    };
    bootstrap();
    return () => {
      active = false;
    };
  }, [refreshUser]);

  const login = useCallback(
    async (payload: {
      email: string;
      password: string;
      rememberMe?: boolean;
    }) => {
      const res = await api.post<{ user: User; csrfToken?: string }>(
        "/api/auth/login",
        payload,
      );
      setCsrfToken(res.data.csrfToken);
      setUser(res.data.user);
      return res.data.user;
    },
    [],
  );

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      role: "user" | "provider";
    }) => {
      const res = await api.post<{ user: User; csrfToken?: string }>(
        "/api/auth/register",
        payload,
      );
      setCsrfToken(res.data.csrfToken);
      setUser(res.data.user);
      return res.data.user;
    },
    [],
  );

  const demoLogin = useCallback(async (role: UserRole) => {
    const res = await api.post<{ user: User; csrfToken?: string }>(
      "/api/auth/demo-login",
      { role },
    );
    setCsrfToken(res.data.csrfToken);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/api/auth/logout");
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        demoLoginEnabled,
        login,
        register,
        demoLogin,
        logout,
        refreshUser,
        setUserDirect: setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
};

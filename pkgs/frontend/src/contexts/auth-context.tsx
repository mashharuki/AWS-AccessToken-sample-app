import { decodeJwt } from "jose";
import {
  createContext,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { resolveApiBaseUrl } from "../config/runtime-config.js";

interface UserInfo {
  id: string;
  username: string;
}

interface AuthContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: UserInfo | null;
  accessToken: string | null;
  csrfToken: string | null;
  login: (username: string, password: string) => Promise<void>;
  signup: (username: string, password: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
}

interface LoginResponse {
  accessToken: string;
  user: UserInfo;
  csrfToken?: string;
}

interface SignupResponse extends LoginResponse {}

interface RefreshResponse {
  accessToken: string;
}

const API_BASE_URL = resolveApiBaseUrl({
  envValue: import.meta.env.VITE_API_BASE_URL,
  windowOrigin: window.location.origin,
});

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);

/**
 * 認証コンテキストプロバイダー
 * @param param0
 * @returns
 */
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true); // Start with loading state
  const refreshInProgress = useRef(false);

  /**
   * ログイン処理
   */
  const login = useCallback(async (username: string, password: string) => {
    // login API呼び出し
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ username, password }),
    });

    if (!res.ok) {
      throw new Error("Login failed");
    }

    const data = (await res.json()) as LoginResponse;
    if (!data.accessToken || !data.user?.id || !data.user?.username) {
      throw new Error("Invalid login response");
    }

    setAccessToken(data.accessToken);
    setUser(data.user);
    setCsrfToken(data.csrfToken ?? null);
  }, []);

  /**
   * サインアップ処理
   */
  const signup = useCallback(async (username: string, password: string) => {
    const res = await fetch(`${API_BASE_URL}/auth/signup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ username, password }),
    });

    if (!res.ok) {
      throw new Error("Signup failed");
    }

    const data = (await res.json()) as SignupResponse;
    if (!data.accessToken || !data.user?.id || !data.user?.username) {
      throw new Error("Invalid signup response");
    }

    setAccessToken(data.accessToken);
    setUser(data.user);
    setCsrfToken(data.csrfToken ?? null);
  }, []);

  /**
   * ログアウト処理
   */
  const logout = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setCsrfToken(null);
  }, []);

  /**
   * リフレッシュトークン更新処理
   */
  const refresh = useCallback(async () => {
    if (refreshInProgress.current) {
      return;
    }

    refreshInProgress.current = true;
    try {
      // refresh API呼び出し
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });

      if (!res.ok) {
        throw new Error("Refresh failed");
      }

      const data = (await res.json()) as RefreshResponse;
      if (!data.accessToken) {
        throw new Error("Invalid refresh response");
      }

      // Decode access token to extract user info
      const payload = decodeJwt(data.accessToken);
      console.log("Decoded JWT payload:", payload);
      const userId = payload.sub as string;
      const username = payload.username as string;

      if (!userId || !username) {
        throw new Error("Invalid token payload");
      }

      setAccessToken(data.accessToken);
      setUser({
        id: userId,
        username: username,
      });
    } catch (error) {
      setAccessToken(null);
      setUser(null);
      setCsrfToken(null);
      throw error;
    } finally {
      refreshInProgress.current = false;
    }
  }, []);

  // Initial refresh attempt on mount
  useEffect(() => {
    const initAuth = async () => {
      try {
        await refresh();
      } catch (error) {
        // Refresh failure should leave the app unauthenticated.
        console.log("Initial auth refresh failed:", error);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, [refresh]);

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: Boolean(accessToken),
      isLoading,
      user,
      accessToken,
      csrfToken,
      login,
      signup,
      logout,
      refresh,
    }),
    [accessToken, user, csrfToken, isLoading, login, signup, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

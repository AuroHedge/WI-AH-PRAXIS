import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { ApiError, api } from "../lib/api";
import type { AuthUser } from "../lib/api";
import { hydrateProgress, resetProgressCache } from "../lib/storage";
import { hydrateFocus, resetFocusCache } from "../lib/focusStore";
import { hydrateLevels, resetLevelCache } from "../lib/levelStore";
import { hydrateAttempts, resetAttemptCache } from "../lib/attemptStore";
import {
  hydrateRecommendationFeedback,
  resetRecommendationFeedbackCache,
} from "../lib/recommend/feedbackStore";
import { AuthContext } from "./context";
import type { AuthStatus } from "./context";

/**
 * Load the account's saved state before any guarded route renders. If the app
 * painted the dashboard first, a view could save its default position over the
 * real one while the download is still in flight.
 */
async function hydrateAccount(account: AuthUser) {
  await Promise.allSettled([
    hydrateProgress(),
    hydrateFocus(),
    hydrateLevels(),
    hydrateAttempts(),
    hydrateRecommendationFeedback(),
  ]);

  return account;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Ask the server who we are on first paint. The session lives in an
  // HttpOnly cookie, so there is nothing to read from JavaScript.
  useEffect(() => {
    let cancelled = false;

    api
      .me()
      .then(async ({ user: account }) => {
        if (cancelled) return;

        await hydrateAccount(account);

        if (cancelled) return;

        setUser(account);
        setStatus("authenticated");
      })
      .catch((cause: unknown) => {
        if (cancelled) return;

        if (cause instanceof ApiError && cause.status === 401) {
          setStatus("anonymous");
          return;
        }

        setError(
          cause instanceof ApiError ? cause.message : "Нет связи с сервером"
        );
        setStatus("anonymous");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    setError(null);

    const { user: account } = await api.login(username, password);

    resetProgressCache();
    await hydrateAccount(account);

    setUser(account);
    setStatus("authenticated");
  }, []);

  const register = useCallback(async (username: string, password: string) => {
    setError(null);

    const { user: account } = await api.register(username, password);

    resetProgressCache();
    await hydrateAccount(account);

    setUser(account);
    setStatus("authenticated");
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      resetProgressCache();
      resetFocusCache();
      resetLevelCache();
      resetAttemptCache();
      resetRecommendationFeedbackCache();
      setUser(null);
      setStatus("anonymous");
    }
  }, []);

  const value = useMemo(
    () => ({ status, user, error, login, register, logout }),
    [status, user, error, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

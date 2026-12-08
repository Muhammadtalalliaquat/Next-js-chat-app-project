"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, tokenStore } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [ready, setReady] = useState(false);

  // Restore the session from the stored token.
  useEffect(() => {
    const stored = tokenStore.get();
    const check = stored
      ? api("/auth/me", { token: stored })
          .then(({ user }) => {
            setUser(user);
            setToken(stored);
          })
          .catch((err) => {
            if (err.status === 401) tokenStore.clear();
          })
      : Promise.resolve();
    check.finally(() => setReady(true));
  }, []);

  const startSession = useCallback(({ user, token }) => {
    tokenStore.set(token);
    setToken(token);
    setUser(user);
    return user;
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      ready,
      setUser,
      startSession,
      login: async (email, password) => startSession(await api("/auth/login", { method: "POST", body: { email, password } })),
      register: async (name, email, password) =>
        startSession(await api("/auth/register", { method: "POST", body: { name, email, password } })),
      logout: () => {
        tokenStore.clear();
        setToken(null);
        setUser(null);
      },
    }),
    [user, token, ready, startSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

// Sends visitors who arrive already signed in away from the sign-in pages.
// Decides once, so it doesn't fight the page's own redirect after a submit.
export function useRedirectIfSignedIn(to = "/chats") {
  const { user, ready } = useAuth();
  const router = useRouter();
  const decided = useRef(false);
  useEffect(() => {
    if (!ready || decided.current) return;
    decided.current = true;
    if (user) router.replace(to);
  }, [ready, user, router, to]);
}

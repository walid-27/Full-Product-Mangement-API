import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, onUnauthorized, tokenStore, userStore } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => userStore.get());
  const [token, setToken] = useState(() => tokenStore.get());
  const [booting, setBooting] = useState(() => Boolean(tokenStore.get()));

  const clearSession = useCallback(() => {
    tokenStore.clear();
    userStore.clear();
    setUser(null);
    setToken(null);
  }, []);

  useEffect(() => {
    onUnauthorized(clearSession);
  }, [clearSession]);

  // Validate the stored token on boot and refresh the profile.
  useEffect(() => {
    if (!token) {
      setBooting(false);
      return;
    }

    let cancelled = false;

    api.auth
      .me()
      .then((data) => {
        if (cancelled) return;
        setUser(data.user);
        userStore.set(data.user);
      })
      .catch(() => {
        if (!cancelled) clearSession();
      })
      .finally(() => {
        if (!cancelled) setBooting(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, clearSession]);

  const login = useCallback(async (email, password) => {
    const data = await api.auth.login({ email, password });
    const payload = data.register || {};

    if (!payload.token) throw new Error("The API did not return a token");

    tokenStore.set(payload.token);
    const profile = { name: payload.name, email: payload.email };
    userStore.set(profile);
    setUser(profile);
    setToken(payload.token);

    return profile;
  }, []);

  const register = useCallback(
    async (name, email, password) => {
      await api.auth.register({ name, email, password });
      return login(email, password);
    },
    [login]
  );

  const value = useMemo(
    () => ({ user, token, booting, isAuthenticated: Boolean(token), login, register, logout: clearSession }),
    [user, token, booting, login, register, clearSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
};

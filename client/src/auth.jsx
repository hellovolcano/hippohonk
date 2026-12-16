import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

// One shared copy of the logged-in user for the whole app. Previously every
// useAuth() call fetched /api/users/me on its own, once, when it mounted, so
// anything that stays mounted across navigation (like the header) never saw
// a login until a full page refresh. Now there's a single fetch here, and
// refresh() lets login/signup/profile edits update every consumer at once.
const AuthContext = createContext(null);

async function fetchCurrentUser() {
  const res = await fetch("/api/users/me", { credentials: "include" });
  return res.ok ? res.json() : null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await fetchCurrentUser();
      setUser(data);
      return data;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({
      user,
      isLoggedIn: !!user,
      isReviewer: !!user?.reviewer,
      isAdmin: !!user?.admin,
      loading,
      refresh,
    }),
    [user, loading, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return context;
}

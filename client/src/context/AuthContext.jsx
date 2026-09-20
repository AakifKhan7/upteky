import { createContext, useCallback, useEffect, useState } from "react";
import authApi from "../api/auth.api.js";
import { setUnauthorizedHandler, tokenStore } from "../api/client.js";

const AuthContext = createContext(null);

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => tokenStore.read());
  const [restoring, setRestoring] = useState(Boolean(tokenStore.read()));

  const signOut = useCallback(() => {
    tokenStore.clear();
    setToken(null);
    setUser(null);
  }, []);

  const signIn = useCallback((issuedToken, signedInUser) => {
    tokenStore.write(issuedToken);
    setToken(issuedToken);
    setUser(signedInUser);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(signOut);
  }, [signOut]);

  useEffect(() => {
    if (!token) {
      setRestoring(false);
      return;
    }

    let active = true;
    authApi
      .me()
      .then(({ user: profile }) => {
        if (active) setUser(profile);
      })
      .catch(() => {
        if (active) signOut();
      })
      .finally(() => {
        if (active) setRestoring(false);
      });

    return () => {
      active = false;
    };
  }, [token, signOut]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      signOut();
    }
  }, [signOut]);

  return (
    <AuthContext.Provider value={{ user, token, restoring, isAuthenticated: Boolean(token), signIn, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export { AuthContext, AuthProvider };

import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem("dt_token") || null);
  const [username, setUsername] = useState(
    localStorage.getItem("dt_username") || null
  );

  function login(newToken, newUsername) {
    localStorage.setItem("dt_token", newToken);
    localStorage.setItem("dt_username", newUsername);
    setToken(newToken);
    setUsername(newUsername);
  }

  function logout() {
    localStorage.removeItem("dt_token");
    localStorage.removeItem("dt_username");
    setToken(null);
    setUsername(null);
  }

  return (
    <AuthContext.Provider value={{ token, username, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

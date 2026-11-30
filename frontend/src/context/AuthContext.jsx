
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load existing authenticated user.
  useEffect(() => {
    const loadUser = async () => {
      const accessToken = localStorage.getItem("access_token");

      if (!accessToken) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get("/auth/me/");
        setUser(response.data.user);
      } catch (error) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  // Save authentication tokens and user.
  const saveAuthentication = (data) => {
    const { user, tokens } = data;

    localStorage.setItem("access_token", tokens.access);
    localStorage.setItem("refresh_token", tokens.refresh);

    setUser(user);

    return user;
  };

  // Email and password login.
  const login = async (email, password) => {
    const response = await api.post("/auth/login/", {
      email,
      password,
    });

    return saveAuthentication(response.data);
  };

  // Google login.
  const googleLogin = async (credential) => {
    const response = await api.post("/auth/google/", {
      credential,
    });

    return saveAuthentication(response.data);
  };

  // Register customer.
  const register = async (userData) => {
    const response = await api.post(
      "/auth/register/",
      userData
    );

    return response.data;
  };

  // Logout.
  const logout = async () => {
    const refreshToken = localStorage.getItem("refresh_token");

    try {
      if (refreshToken) {
        await api.post("/auth/logout/", {
          refresh: refreshToken,
        });
      }
    } finally {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      setUser(null);
    }
  };

  // Update profile.
  const updateProfile = async (profileData) => {
    const response = await api.patch(
      "/auth/me/",
      profileData
    );

    setUser(response.data.user);

    return response.data;
  };

  const value = {
    user,
    loading,
    login,
    googleLogin,
    register,
    logout,
    updateProfile,
    isAuthenticated: Boolean(user),
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}

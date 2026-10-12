
import type { AuthProvider } from "@refinedev/core";
import { api } from "@/lib/api";

export const authProvider: AuthProvider = {
  login: async ({ email, password }) => {
    try {
      const response = await api.post("/api/v1/auth/admin/login", {
        email,
        password,
        device: {
          deviceId: "trix-admin-web",
          platform: "WEB",
          appVersion: "1.0.0",
        },
      });

      const { accessToken, refreshToken, user } = response.data;

      localStorage.setItem("trix_access_token", accessToken);
      localStorage.setItem("trix_refresh_token", refreshToken);
      localStorage.setItem("trix_user", JSON.stringify(user));

      return {
        success: true,
        redirectTo: "/",
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          name: "LoginError",
          message:
            error.response?.data?.message ?? "Invalid email or password",
        },
      };
    }
  },

  logout: async () => {
    localStorage.removeItem("trix_access_token");
    localStorage.removeItem("trix_refresh_token");
    localStorage.removeItem("trix_user");

    return {
      success: true,
      redirectTo: "/login",
    };
  },

  check: async () => {
    const token = localStorage.getItem("trix_access_token");

    if (token) {
      return { authenticated: true };
    }

    return {
      authenticated: false,
      redirectTo: "/login",
      logout: true,
    };
  },

  getIdentity: async () => {
    const user = localStorage.getItem("trix_user");
    return user ? JSON.parse(user) : null;
  },

  onError: async (error) => {
    if (error.status === 401) {
      return {
        logout: true,
        redirectTo: "/login",
      };
    }

    return {};
  },
};

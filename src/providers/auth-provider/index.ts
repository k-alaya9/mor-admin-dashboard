
import type { AuthProvider } from "@refinedev/core";
import { api } from "@/lib/api";
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY, ADMIN_DEVICE_ID } from "@/lib/storage-keys";

export const authProvider: AuthProvider = {
  login: async ({ email, password }) => {
    try {
      const response = await api.post("/api/v1/auth/admin/login", {
        email,
        password,
        device: {
          deviceId: ADMIN_DEVICE_ID,
          platform: "WEB",
          appVersion: "1.0.0",
        },
      });

      const { accessToken, refreshToken, user } = response.data;

      localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
      localStorage.setItem(USER_KEY, JSON.stringify(user));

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
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);

    return {
      success: true,
      redirectTo: "/login",
    };
  },

  check: async () => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);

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
    const user = localStorage.getItem(USER_KEY);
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

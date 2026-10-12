
import axios from "axios";

const baseURL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export const api = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const accessToken = localStorage.getItem("trix_access_token");

    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== "undefined") {
      const status = error.response?.status;
      const code = error.response?.data?.code;
      const requestUrl = error.config?.url ?? "";

      const isLoginRequest = requestUrl.includes(
        "/api/v1/auth/admin/login",
      );

      const isAuthError =
        status === 401 ||
        code === "ACCESS_TOKEN_EXPIRED" ||
        code === "AUTH_REQUIRED";

      if (isAuthError && !isLoginRequest) {
        localStorage.removeItem("trix_access_token");
        localStorage.removeItem("trix_refresh_token");
        localStorage.removeItem("trix_user");

        if (window.location.pathname !== "/login") {
          window.location.replace("/login");
        }
      }
    }

    return Promise.reject(error);
  },
);

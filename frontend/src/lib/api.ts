import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const API_ORIGIN = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

let csrfTokenMemory: string | null = null;
let csrfPromise: Promise<string> | null = null;

export const api = axios.create({
  baseURL: API_ORIGIN,
  withCredentials: true,
  timeout: 15_000,
});

export const resolveMediaUrl = (path?: string | null): string | null => {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("blob:")) {
    return path;
  }
  return API_ORIGIN ? `${API_ORIGIN}${path}` : path;
};

export const ensureCsrfToken = async (forceRefresh = false): Promise<string> => {
  if (csrfTokenMemory && !forceRefresh) return csrfTokenMemory;
  if (!csrfPromise || forceRefresh) {
    csrfPromise = api
      .get<{ csrfToken: string }>("/api/auth/csrf")
      .then((res) => {
        csrfTokenMemory = res.data.csrfToken;
        return csrfTokenMemory;
      })
      .finally(() => {
        csrfPromise = null;
      });
  }
  return csrfPromise;
};

export const setCsrfToken = (token?: string | null) => {
  if (token) csrfTokenMemory = token;
};

const MUTATING_METHODS = new Set(["post", "put", "patch", "delete"]);

api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const method = (config.method || "get").toLowerCase();
  if (MUTATING_METHODS.has(method)) {
    const token = await ensureCsrfToken(false);
    config.headers.set("X-CSRF-Token", token);
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (
      response.data &&
      typeof response.data === "object" &&
      "csrfToken" in response.data &&
      typeof response.data.csrfToken === "string"
    ) {
      csrfTokenMemory = response.data.csrfToken;
    }
    return response;
  },
  async (error: AxiosError<{ message?: string }>) => {
    const original = error.config as
      | (InternalAxiosRequestConfig & { _csrfRetried?: boolean })
      | undefined;

    if (
      error.response?.status === 403 &&
      original &&
      !original._csrfRetried &&
      error.response.data?.message?.toLowerCase().includes("csrf")
    ) {
      original._csrfRetried = true;
      const freshToken = await ensureCsrfToken(true);
      original.headers.set("X-CSRF-Token", freshToken);
      return api(original);
    }

    return Promise.reject(error);
  },
);

export const getApiErrorMessage = (
  err: unknown,
  fallback = "Something went wrong. Please try again.",
): string => {
  if (axios.isAxiosError(err)) {
    const msg = (err.response?.data as { message?: string } | undefined)?.message;
    if (msg) return msg;
    if (err.code === "ECONNABORTED") {
      return "Request timed out. Check your connection and try again.";
    }
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
};

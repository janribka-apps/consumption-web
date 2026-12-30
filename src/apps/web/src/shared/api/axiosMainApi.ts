import axios from "axios";
import HttpStatusCodes from "http-status";

import { useAuthStore } from "@web/features/auth/model/store/authStore";

import type { AuthSession } from "@web/features/auth/model/types/credentials";

const MAIN_API_BASE_URL =
  import.meta.env.MODE !== "production" && import.meta.env.MODE !== "test"
    ? "/api"
    : (
        window.__APP_CONFIG__?.apiBaseUrl ?? import.meta.env.VITE_API_BASE_URL
      ).replace(/\/$/, "");

export const axiosMainApi = axios.create({
  baseURL: MAIN_API_BASE_URL,
});

const CSRF_MUTATING_METHODS = ["post", "put", "patch", "delete"];

// Backend posílá aktuální CSRF token jako hlavičky na KAŽDÉ odpovědi (viz
// ExposeCsrfTokenMiddleware v api) - appka si je jen průběžně ukládá do
// paměti (ne do cookie, tu JS záměrně nesmí číst) a posílá zpátky na
// mutujících requestech. Token je platný po celou session, není potřeba
// ho zvlášť dopředu načítat.
let csrfToken: { name: string; value: string } | null = null;

export const captureCsrfToken = (headers: Record<string, unknown>) => {
  const name = headers["x-csrf-name"];
  const value = headers["x-csrf-value"];

  if (typeof name === "string" && typeof value === "string") {
    csrfToken = { name, value };
  }
};

// axios ignores baseURL for absolute URLs, so such a request would leave our
// API: it must not carry the access token, CSRF token or cookies.
const ABSOLUTE_URL_REGEX = /^([a-z][a-z\d+\-.]*:)?\/\//i;

axiosMainApi.interceptors.request.use((config) => {
  if (config.url && ABSOLUTE_URL_REGEX.test(config.url)) {
    return config;
  }

  const authorizationHeader = config.headers?.["Authorization"];
  const authState = useAuthStore.getState();
  const accessToken = authState.session?.accessToken;

  config.withCredentials = true; // Posílá cookies, které obsahují refresh token

  if (!authorizationHeader && accessToken) {
    config.headers["Authorization"] = `Bearer ${accessToken}`;
  }

  const method = config.method?.toLowerCase();

  if (csrfToken && method && CSRF_MUTATING_METHODS.includes(method)) {
    config.headers["X-CSRF-Name"] = csrfToken.name;
    config.headers["X-CSRF-Value"] = csrfToken.value;
  }

  return config;
});

let refreshInFlightPromise: Promise<AuthSession | null> | null = null;

/**
 * refreshSession - shared refresh-token call, used both by the reactive
 * 403 interceptor below and by the proactive startup check in App.tsx.
 * On success, updates the store's access token. On failure, logs out.
 * Returns the refreshed session, or null if the refresh failed.
 *
 * Concurrent calls collapse into a single in-flight request: the refresh
 * token is rotated on every use, so two simultaneous requests would race
 * over the same token and cause a spurious logout.
 */
export const refreshSession = async (): Promise<AuthSession | null> => {
  if (refreshInFlightPromise) {
    return refreshInFlightPromise;
  }
  // TODO: Otestovat sliding window. POkud nemám začkrtnutý persist login, platnost topkenu je nastavena fioxně na 8 hodin. Pokud je persistLogin zaškrtnutý, platnost tokenu je nastavena na 30 dní a s každým refresh tokenem se přegeneruje refresh token a automatizky s eprodlužuje jeho platnost
  refreshInFlightPromise = (async () => {
    try {
      const refreshResponse = await axios.get<AuthSession>(
        "web/auth/refreshToken",
        {
          baseURL: MAIN_API_BASE_URL,
          withCredentials: true,
        },
      );

      captureCsrfToken(refreshResponse.headers);

      if (refreshResponse.status === HttpStatusCodes.OK) {
        const newSession = refreshResponse.data;

        useAuthStore.getState().setAccessToken(newSession.accessToken);

        return newSession;
      }

      useAuthStore.getState().logout();

      return null;
    } catch (refreshError) {
      console.error("Failed to refresh token:", refreshError);
      useAuthStore.getState().logout();

      return null;
    }
  })();

  try {
    return await refreshInFlightPromise;
  } finally {
    refreshInFlightPromise = null;
  }
};

axiosMainApi.interceptors.response.use(
  (response) => {
    captureCsrfToken(response.headers);

    return response;
  },
  async (error) => {
    if (error.response?.headers) {
      captureCsrfToken(error.response.headers);
    }

    const originalRequest = error.config;

    if (
      error.response?.status === HttpStatusCodes.FORBIDDEN &&
      !originalRequest.sent
    ) {
      originalRequest.sent = true;

      // Without a session there is nothing to refresh: the CSRF token was missing
      // or out of date, and this response has just brought a new one.
      if (!useAuthStore.getState().session) {
        return axiosMainApi(originalRequest);
      }

      const refreshedSession = await refreshSession();

      if (refreshedSession) {
        // The request interceptor adds the new token only when the header is missing
        delete originalRequest.headers["Authorization"];

        return axiosMainApi(originalRequest);
      }

      return Promise.reject(error);
    }

    if (error.response?.status === HttpStatusCodes.UNAUTHORIZED) {
      useAuthStore.getState().logout();
    }

    // Never log the whole error: error.config holds the request body
    // (passwords) and the Authorization header.
    console.error(
      "API error:",
      error.response?.status,
      originalRequest?.method,
      originalRequest?.url,
    );

    return Promise.reject(error);
  },
);

import axios, { AxiosError } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@web/features/auth/model/store/authStore";

import type { AxiosAdapter, InternalAxiosRequestConfig } from "axios";
import type { Mock } from "vitest";

vi.mock("axios", async (importOriginal) => {
  const actual = await importOriginal<typeof import("axios")>();
  return {
    ...actual,
    default: {
      ...actual.default,
      get: vi.fn(),
      create: actual.default.create,
    },
  };
});

vi.mock("@web/features/auth/model/store/authStore", () => ({
  useAuthStore: {
    getState: vi.fn(),
  },
}));

const mockedAxiosGet = axios.get as unknown as Mock;
const mockedGetState = useAuthStore.getState as unknown as Mock;

const okResponse = (config: InternalAxiosRequestConfig) => ({
  data: {},
  status: 200,
  statusText: "OK",
  headers: {},
  config,
});

const errorResponse = (config: InternalAxiosRequestConfig, status: number) =>
  new AxiosError("failed", "ERR_BAD_REQUEST", config, null, {
    data: {},
    status,
    statusText: "",
    headers: {},
    config,
  });

describe("axiosMainApi interceptors", () => {
  let logout: Mock;
  let setAccessToken: Mock;
  let consoleErrorSpy: Mock;

  const loadApi = async (adapter: AxiosAdapter) => {
    const module = await import("../axiosMainApi");
    module.axiosMainApi.defaults.adapter = adapter;

    return module;
  };

  beforeEach(() => {
    vi.resetModules();
    logout = vi.fn();
    setAccessToken = vi.fn();
    mockedGetState.mockReturnValue({
      session: { email: "user@example.com", accessToken: "token-1" },
      logout,
      setAccessToken,
    });
    mockedAxiosGet.mockReset();
    consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined) as unknown as Mock;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("testRequestAddsBearerTokenFromSession", async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      okResponse(config),
    );
    const { axiosMainApi } = await loadApi(adapter);

    await axiosMainApi.get("/items");

    expect(adapter.mock.calls[0][0].headers.get("Authorization")).toBe(
      "Bearer token-1",
    );
  });

  it.each([
    ["post", true],
    ["put", true],
    ["patch", true],
    ["delete", true],
    ["get", false],
  ])(
    "testCsrfHeadersSentOnlyOnMutatingMethods %s",
    async (method, expectedSent) => {
      const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
        okResponse(config),
      );
      const { axiosMainApi, captureCsrfToken } = await loadApi(adapter);
      captureCsrfToken({ "x-csrf-name": "csrf", "x-csrf-value": "csrf-1" });

      await axiosMainApi.request({ url: "/items", method });

      const headers = adapter.mock.calls[0][0].headers;
      expect(headers.get("X-CSRF-Name")).toBe(
        expectedSent ? "csrf" : undefined,
      );
      expect(headers.get("X-CSRF-Value")).toBe(
        expectedSent ? "csrf-1" : undefined,
      );
    },
  );

  it("testUnauthorizedResponseLogsOut", async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      throw errorResponse(config, 401);
    });
    const { axiosMainApi } = await loadApi(adapter);

    await expect(axiosMainApi.get("/items")).rejects.toBeInstanceOf(AxiosError);

    expect(logout).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["retryAlsoForbidden", [403, 403], "rejects"],
    ["retrySucceeds", [403, 200], "resolves"],
  ] as const)(
    "testForbiddenResponseRefreshesAndRetriesOnce %s",
    async (_name, statuses, outcome) => {
      const queue = [...statuses];
      const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
        const status = queue.shift();
        if (status === 200) return okResponse(config);
        throw errorResponse(config, status ?? 403);
      });
      mockedAxiosGet.mockResolvedValue({
        status: 200,
        data: { email: "user@example.com", accessToken: "token-2" },
        headers: {},
      });
      const { axiosMainApi } = await loadApi(adapter);

      await expect(axiosMainApi.get("/items"))[outcome].toBeDefined();

      expect(mockedAxiosGet).toHaveBeenCalledTimes(1);
      expect(adapter).toHaveBeenCalledTimes(2);
      expect(setAccessToken).toHaveBeenCalledWith("token-2");
    },
  );

  it("testRetryAfterRefreshSendsNewToken", async () => {
    const session = { email: "user@example.com", accessToken: "token-1" };
    setAccessToken.mockImplementation((accessToken: string) => {
      session.accessToken = accessToken;
    });
    mockedGetState.mockReturnValue({ session, logout, setAccessToken });
    mockedAxiosGet.mockResolvedValue({
      status: 200,
      data: { email: "user@example.com", accessToken: "token-2" },
      headers: {},
    });
    const sentTokens: unknown[] = [];
    const { axiosMainApi } = await loadApi(async (config) => {
      const token = config.headers.get("Authorization");
      sentTokens.push(token);
      if (token === "Bearer token-2") return okResponse(config);
      throw errorResponse(config, 403);
    });

    await expect(axiosMainApi.get("/items")).resolves.toBeDefined();

    expect(sentTokens).toEqual(["Bearer token-1", "Bearer token-2"]);
  });

  it("testForbiddenWithoutSessionRetriesWithNewCsrfToken", async () => {
    mockedGetState.mockReturnValue({ session: null, logout, setAccessToken });
    const sentTokens: unknown[] = [];
    const { axiosMainApi } = await loadApi(async (config) => {
      const token = config.headers.get("X-CSRF-Value");
      sentTokens.push(token);
      if (token === "csrf-1") return okResponse(config);
      const error = errorResponse(config, 403);
      error.response!.headers = {
        "x-csrf-name": "csrf",
        "x-csrf-value": "csrf-1",
      };
      throw error;
    });

    await expect(
      axiosMainApi.post("/web/auth/login", {}),
    ).resolves.toBeDefined();

    expect(sentTokens).toEqual([undefined, "csrf-1"]);
    expect(mockedAxiosGet).not.toHaveBeenCalled();
    expect(logout).not.toHaveBeenCalled();
  });

  it("testAbsoluteUrlRequestGetsNoAuthorizationOrCsrfHeaders", async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      okResponse(config),
    );
    const { axiosMainApi, captureCsrfToken } = await loadApi(adapter);
    captureCsrfToken({ "x-csrf-name": "csrf", "x-csrf-value": "csrf-1" });

    await axiosMainApi.post("https://other.example.com/collect", {});

    const config = adapter.mock.calls[0][0];
    expect(config.headers.get("Authorization")).toBeUndefined();
    expect(config.headers.get("X-CSRF-Name")).toBeUndefined();
    expect(config.withCredentials).toBeFalsy();
  });

  it("testApiErrorLogDoesNotContainRequestBody", async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      throw errorResponse(config, 400);
    });
    const { axiosMainApi } = await loadApi(adapter);

    await expect(
      axiosMainApi.post("/web/auth/login", { password: "secret-password" }),
    ).rejects.toBeInstanceOf(AxiosError);

    expect(consoleErrorSpy).toHaveBeenCalled();
    expect(JSON.stringify(consoleErrorSpy.mock.calls)).not.toContain(
      "secret-password",
    );
  });
});

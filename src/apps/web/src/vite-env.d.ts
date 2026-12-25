/// <reference types="vite/client" />

declare const __APP_VERSION__: string;

/** Per-environment config from /config.js, generated at container start. Missing locally. */
interface Window {
  __APP_CONFIG__?: {
    apiBaseUrl: string;
    enableDevtools: boolean;
  };
}

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_PUBLIC_URL: string;
  readonly VITE_ENABLE_DEVTOOLS: "true" | "false";
  readonly NODE_ENV?: string;
  readonly [key: string]: string | undefined;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

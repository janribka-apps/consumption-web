// Local development and e2e tests: no runtime config, the app falls back to import.meta.env.
// In the container nginx serves /config.js generated at start by
// docker/prod/40-runtime-config.sh instead of this file.

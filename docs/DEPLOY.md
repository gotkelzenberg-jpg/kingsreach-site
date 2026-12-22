# Deploying

- Cloudflare Workers Builds watches this repo. A push to `main` deploys; other branches get preview URLs.
- `site/` holds the static pages, styles, scripts and images. `worker/index.js` serves them and the `/api/*` routes.
- `/api/status` pings the Minecraft server (54.39.73.87:25569) and caches the result for 30 seconds.
- No secrets are stored in this repo. Future keys (Tebex, Discord, server signing key) go in Worker secrets.

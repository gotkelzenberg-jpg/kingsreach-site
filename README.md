# Kings Reach website

Official website, store and player portal for the Kings Reach Minecraft server (`play.kingsreach.net`).

- Hosting: Cloudflare Workers (static assets + API), D1 database
- Store: Tebex headless checkout
- Sign-in: Discord, with Minecraft accounts linked in game via `/link`

Plan: see the "Kings Reach website, store and portal: technical plan" doc.
No secrets are ever committed here; keys live in Cloudflare Worker secrets.

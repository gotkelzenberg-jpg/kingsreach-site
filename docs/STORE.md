# Store setup (Tebex)

The store page is `site/store/`. Checkout goes through `/api/store/checkout` in the Worker, which
makes a Tebex basket for the player's name and sends them to Tebex's checkout. Until the values
below are set, every button says the store opens at launch.

## 1. Install the Tebex plugin on the server
Download the official Tebex plugin for Paper, drop it in `plugins/`, restart, then run
`tebex secret <your server secret key>` in the console. The secret key stays on the server.

## 2. Create the packages
| Package  | Type                  | Price  | On purchase                       | On expiry                    |
|----------|-----------------------|--------|-----------------------------------|------------------------------|
| Courtier | Subscription, monthly | $4.99  | `kr vip set {username} courtier`  | `kr vip remove {username}`   |
| Noble    | Subscription, monthly | $9.99  | `kr vip set {username} noble`     | `kr vip remove {username}`   |
| Regent   | Subscription, monthly | $19.99 | `kr vip set {username} regent`    | `kr vip remove {username}`   |
| Wardrobe Feast | One-time | $2.99  | `kr feast {username} wardrobe` | — |
| Common Feast   | One-time | $1.99  | `kr feast {username} common`   | — |
| Royal Feast    | One-time | $4.99  | `kr feast {username} royal`    | — |
| Dragon Feast   | One-time | $9.99  | `kr feast {username} dragon`   | — |

Each feast gives the buyer and every registered player one key (offline players get a Royal Post letter).
The odds on the store page come from `data/crates.yml` and `data/kits.yml`. If you change the crates
on the server, copy the new files here so the page stays accurate.

Use `set`, not `grant`, so moving to a lower tier works. Nothing is needed on renewal.
Monthly keys and decrees come from `/vip claim` in game, once per month.

## 3. Connect the site
In `wrangler.jsonc` add:
```
"vars": {
  "TEBEX_TOKEN": "<webstore PUBLIC token>",
  "PKG_COURTIER": "<package id>", "PKG_NOBLE": "<package id>",
  "PKG_REGENT": "<package id>",
  "PKG_FEAST_WARDROBE": "<id>", "PKG_FEAST_COMMON": "<id>", "PKG_FEAST_ROYAL": "<id>", "PKG_FEAST_DRAGON": "<id>"
}
```
The public token is meant to be public. Never put the private key or server secret here.

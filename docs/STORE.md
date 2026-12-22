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
| Royal Feast | One-time           | $2.99  | `kr feast {username}`: a key for the buyer and every registered player (offline players by Royal Post) | — |
| Feast for another crate | One-time | your price | `kr feast {username} <crate>` (common, royal, dragon…) | — |

Use `set`, not `grant`, so moving to a lower tier works. Nothing is needed on renewal.
Monthly keys and decrees come from `/vip claim` in game, once per month.

## 3. Connect the site
In `wrangler.jsonc` add:
```
"vars": {
  "TEBEX_TOKEN": "<webstore PUBLIC token>",
  "PKG_COURTIER": "<package id>", "PKG_NOBLE": "<package id>",
  "PKG_REGENT": "<package id>",  "PKG_FEAST": "<package id>"
}
```
The public token is meant to be public. Never put the private key or server secret here.

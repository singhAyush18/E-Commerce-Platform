# Fieldwork Supply

Fieldwork Supply is a MERN e-commerce project for a fictional outdoor gear shop. It includes a customer storefront, a MongoDB-backed order system, and an admin area. All catalogue images and fonts are served locally. Prices are displayed in USD.

## Features

- Register, sign in, and sign out. The API hashes passwords with bcrypt and stores JWTs in HTTP-only cookies. Customer and administrator permissions are enforced by the API.
- Browse 16 sample products across five categories. Search by product name, filter by category or price, sort by price, and view product details, inventory, and related gear.
- Use a cart that persists in the browser. Adjust quantities, enter a shipping address, and follow orders from checkout through delivery.
- Use Stripe-hosted Checkout in test mode or the labelled demo checkout. Both modes record orders in MongoDB and use database prices and stock. Demo orders appear in order counts. Only verified Stripe test payments appear in the admin revenue total.
- Add, edit, and remove catalogue items, manage stock, view order details, and advance fulfillment through **Placed → Processing → Shipped → Delivered**. Product removals preserve historical order details.

## Stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, React Router |
| Backend | Node.js, Express, Zod |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt, HTTP-only cookies |
| Payments | Stripe Checkout in test mode, signed webhooks, demo checkout |

## Project layout

```text
client/
  public/images/       Hero and product images
  src/components/     Shared UI and navigation
  src/pages/          Storefront, checkout, accounts, and admin pages
  src/state/          Authentication and cart state
  .env.example
server/
  src/config/         Configuration, MongoDB, and Stripe
  src/controllers/    Request handlers and validation
  src/middleware/     Route permissions and error handling
  src/models/         User, product, and order schemas
  src/routes/         Express routers
  src/services/       Stock reservation and payment fulfillment
  src/seed/           Sample products and demo accounts
  .env.example
README.md
package.json          npm workspace commands
package-lock.json
```

## Run locally

Use Node.js **22.13+ on the 22.x line** or **24+**, with npm. Commands below use a POSIX shell and run from the project root.

```sh
npm ci
cp client/.env.example client/.env
cp server/.env.example server/.env
node -e "require('node:fs').appendFileSync('server/.env', 'JWT_SECRET=' + require('node:crypto').randomBytes(32).toString('hex') + '\\n')"
```

### MongoDB setup

Checkout reserves inventory and creates orders together in a transaction. Use a replica set or Atlas. For local development, one node is sufficient. [MongoDB replica-set documentation](https://www.mongodb.com/docs/manual/tutorial/deploy-replica-set/)

**Option A · Docker**

```sh
docker run -d --name fieldwork-mongo -p 127.0.0.1:27017:27017 \
  -v fieldwork-data:/data/db mongo:8.0 --replSet rs0 --bind_ip_all --wiredTigerCacheSizeGB 0.5
docker exec fieldwork-mongo mongosh --quiet --eval 'rs.initiate({_id:"rs0",members:[{_id:0,host:"localhost:27017"}]})'
```

If the second command runs before the container starts accepting connections, run it again. Wait for `docker exec fieldwork-mongo mongosh --quiet --eval "db.hello().isWritablePrimary"` to return `true`. Use `docker start fieldwork-mongo` to restart the database on later runs.

**Option B · Native MongoDB**

With `mongod` and `mongosh` installed, start the server in a terminal.

```sh
mkdir -p .mongo
mongod --dbpath .mongo --port 27017 --bind_ip 127.0.0.1 --replSet rs0 --wiredTigerCacheSizeGB 0.5
```

Initialize the replica set once from a second terminal and wait for it to elect a primary.

```sh
mongosh --quiet --eval 'rs.initiate({_id:"rs0",members:[{_id:0,host:"localhost:27017"}]})'
mongosh --quiet --eval 'db.hello().isWritablePrimary'
```

For **MongoDB Atlas**, create a cluster and database user, allow your development IP in Atlas, and set `MONGODB_URI` in `server/.env` to the cluster URI with the `fieldwork` database name.

### Seed and start

```sh
npm run seed
npm run dev
```

Open **http://localhost:5173**. The API listens at **http://localhost:4000/api**. The seed command inserts missing samples without resetting existing accounts, products, or stock. Use the demo accounts with a local or disposable demo database.

| Role | Email | Password |
| --- | --- | --- |
| Customer | `customer@fieldwork.example` | `CustomerDemo123!` |
| Admin | `admin@fieldwork.example` | `AdminDemo123!` |

```sh
npm run lint
npm run build
CLIENT_ORIGIN=http://localhost:4000 npm start
```

The last command serves the built frontend and API together at **http://localhost:4000**. Stop the development server before running it.

### Environment variables

| File | Variable | Purpose |
| --- | --- | --- |
| `server/.env` | `PORT` | API port, default `4000` |
| `server/.env` | `MONGODB_URI` | Local replica-set or Atlas connection string |
| `server/.env` | `JWT_SECRET` | Required random signing secret of at least 32 bytes |
| `server/.env` | `CLIENT_ORIGIN` | Exact browser origin and Stripe return destination. Defaults to `http://localhost:5173` |
| `server/.env` | `COOKIE_SECURE` | Set `true` when serving the app over HTTPS |
| `server/.env` | `STRIPE_SECRET_KEY` | Optional `sk_test_` key |
| `server/.env` | `STRIPE_WEBHOOK_SECRET` | Optional webhook signing secret beginning with `whsec_` |
| `client/.env` | `VITE_API_URL` | API base URL. Defaults to `/api` for the proxy and bundled deployment |
| `client/.env` | `API_PROXY_TARGET` | Vite development proxy target. Defaults to `http://localhost:4000` |

For local cookie-based sign-in, open the frontend at the origin configured in `CLIENT_ORIGIN`. A separate frontend and API should use the same site, for example via a reverse proxy that forwards `/api`.

## Stripe test mode

Demo checkout is active whenever either Stripe credential is empty. It uses the same stock and order logic without collecting payment. A demo order is recorded with a distinct payment status.

1. Set `STRIPE_SECRET_KEY` to your Stripe sandbox secret key. Install the Stripe CLI, sign in with `stripe login`, and leave the listener running.

   ```sh
   stripe listen \
     --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired \
     --forward-to http://localhost:4000/api/stripe/webhook
   ```

2. Put the signing secret printed by the listener into `STRIPE_WEBHOOK_SECRET` and restart the API.
3. Place an order. On Stripe Checkout, use test card `4242 4242 4242 4242`, a future expiry date, and any three-digit CVC. Follow the redirect back to the order. [Stripe Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment.md?ui=full-page) · [Stripe test cards](https://docs.stripe.com/testing#cards)

Stripe orders reserve stock while awaiting payment. The signed webhook and the authenticated return route verify the Checkout Session against the order ID, amount, currency, and test-mode payment state. Repeated events leave the same payment result. Cancellation, expiry, and payment failure release reserved stock. The API periodically reconciles expired reservations with Stripe to recover from missed expiry events.

## Recommendations

The product details page shows up to four in-stock alternatives. A candidate qualifies if it shares the product's category or at least one tag. The score is **3 points for the same category plus 2 points per shared tag**. The API sorts candidates by score descending, breaks ties alphabetically by product name, and excludes the current product and archived items. The algorithm uses MongoDB product data and runs entirely on the server.

## API overview

Requests with bodies use JSON. Authentication uses the session cookie set by registration or login. Catalogue and listing endpoints support `page` and `limit` where applicable.

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /api/health` | Public | API and database health |
| `POST /api/auth/register` | Public | Create a customer account and sign in |
| `POST /api/auth/login`, `POST /api/auth/logout` | Public | Start or clear the browser session |
| `GET /api/auth/me` | Signed in | Current account and role |
| `GET /api/products` | Public | Catalogue. Query options are `q`, `category`, `sort` (`featured`, `price-asc`, `price-desc`), `min` and `max` in cents, and comma-separated `ids` |
| `GET /api/products/categories` | Public | Active product categories |
| `GET /api/products/:slug`, `GET /api/products/:slug/related` | Public | Product details and recommendations |
| `GET /api/orders/mode` | Public | Active checkout mode |
| `POST /api/orders` | Signed in | Submit a UUID `requestId`, shipping details, and `{ productId, quantity }` items |
| `GET /api/orders`, `GET /api/orders/:id` | Order owner | Order history and details. A Stripe return can include `session_id` for verification |
| `POST /api/orders/:id/resume`, `POST /api/orders/:id/cancel` | Order owner | Resume or cancel a pending Stripe session |
| `POST /api/stripe/webhook` | Stripe signature | Verify payment, expiry, and failure events |
| `GET /api/admin/summary` | Admin | Product, user, order, and verified Stripe test revenue totals |
| `GET /api/admin/products`, `POST /api/admin/products` | Admin | List or create inventory items |
| `PATCH /api/admin/products/:id`, `DELETE /api/admin/products/:id` | Admin | Update or archive an item |
| `GET /api/admin/orders` | Admin | View customer orders, optionally filtered by `status` |
| `PATCH /api/admin/orders/:id/status` | Admin | Advance the fulfillment status |

## Sample media

The bundled [hero and catalogue photos](client/public/images) were created with the built-in ImageGen tool and saved as WebP files. The contact sheet was cropped into individual images in [seed catalogue order](server/src/seed/products.js).

<details>
<summary>Image generation prompts</summary>

**Storefront hero**

> Create a wide landscape 3:2 realistic editorial photograph for a premium outdoors equipment ecommerce website hero. A single small human hiker seen from behind with a muted burnt-orange rucksack and charcoal jacket is on the RIGHT THIRD of the composition, looking across a broad misty mountain valley, steep fir forest, green rocky ledges and dramatic ridges in the Pacific Northwest near Mount Rainier. Left third primarily dark, shaded forested slope with low visual noise to support white HTML typography. The person on the right is framed enough to see their torso and legs, with backpack as colorful focal point. Rugged cool mossy greens and soft diffused clouded daylight, analog outdoor magazine photography with subtle grain and strong depth. Photograph only, no text logos borders overlays.

**Product contact sheet**

> Create a premium realistic ecommerce studio photograph CONTACT SHEET in a square canvas. EXACTLY 4 by 4 equal square cells, touch edge to edge, with absolutely no gutters, borders, panels, labels, letters or text. Each cell background is seamless pale warm oatmeal #efede6, same backdrop and soft natural studio shadows. Think sixteen actual independent product photos tiled in a perfectly aligned 4x4 contact sheet. Every product is centered in its own cell, leaves 12 percent safety margin on every side, and never crosses a grid line. Row 1 left to right: dark olive green 32L rugged hiking backpack with front stretch pocket and tan zipper pulls, matte burnt orange insulated bottle with black loop cap, tan leather hiking boot pair with dark green soles and matching laces, classic cypress green dome camping tent. Row 2 left to right: rust orange rolled-out mummy sleeping bag, slate blue frameless daypack with bungee cord, gray headlamp on black strap, sage olive hooded rain shell. Row 3 left to right: silver camping pot nested set with lid, pale beige trail runners pair, beige fleece pullover with short chest zipper, moss green enamel camping mug. Row 4 left to right: deep burgundy merino hiking sock pair neatly folded, light tan folding chair with dark aluminum frame, tall black and charcoal carbon trekking poles angled diagonally, dark olive folded roll-top dry bag. Studio quality materials accurately rendered. No humans, no brand logos or text. Every individual square will be precisely cropped from the 4x4 sheet.

</details>

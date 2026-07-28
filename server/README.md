# Local Market — Server Setup

## 1. Copy these files into your existing `server/` folder
Overwrite `index.js`, `routes/auth.js`, `routes/businesses.js`, `routes/requests.js`, `routes/reviews.js`, `routes/media.js`. Add `routes/reports.js`, `middleware/rateLimiter.js`, `migrations/002_improvements.sql`.

## 2. Install the new packages
```bash
npm install bcryptjs jsonwebtoken multer express-rate-limit
```

## 3. Run migrations (002 then 003, in addition to 001)
```bash
psql -U postgres -d local_market_dev -f migrations/002_improvements.sql
psql -U postgres -d local_market_dev -f migrations/003_support_contact.sql
```
003 makes `reporter_id` on `reports` nullable so anonymous visitors can use the public Contact Us form without an account.
This creates every table (users, categories, regions, businesses, media, requests, offers, reviews, occasions, occasion_categories) and seeds:
- 8 launch categories (Mascot Dancers, MC/Event Host, Saxophonist, Singers, Tailors, Hair Dresser, Gele & Makeup, Traditional Cook)
- 6 African sub-regions
- 4 starter occasions (Traditional Wedding, Naming Ceremony, Birthday Party, Church/Anniversary) with category mappings

If you already ran the old `categories` table from Stage 3, drop it first: `DROP TABLE categories CASCADE;` then re-run the migration — CASCADE is safe here since nothing references it yet in your dev data.

## 5. Create your first admin user
There's no signup route for admin, on purpose (see middleware/auth.js comments). Create one directly:
```bash
node -e "
const bcrypt = require('bcryptjs');
bcrypt.hash('yourpassword', 10).then(hash => console.log(hash));
"
```
Copy the printed hash, then in `psql`:
```sql
INSERT INTO users (email, password_hash, role) VALUES ('you@admin.com', 'PASTE_HASH_HERE', 'admin');
```

## 6. Restart the server
```bash
node index.js
```

## What's real vs. placeholder in this pass
- **Real:** all CRUD, auth (JWT), role checks, review average recalculation, occasion bundle ranking with cold-start fallback
- **Placeholder:** media storage is local disk (`/uploads`), not DigitalOcean Spaces yet — swapping that is a small change in `routes/media.js` only, isolated on purpose
- **Not built yet:** email notifications (would need a real email service), payments, in-app messaging (by design — WhatsApp/Call links only)

## Full route list
```
POST   /api/auth/signup
POST   /api/auth/login

GET    /api/categories
GET    /api/categories/all              (admin)
POST   /api/categories                  (admin)
PATCH  /api/categories/:id              (admin)

GET    /api/regions

GET    /api/businesses
GET    /api/businesses/mine             (business, own profile)
GET    /api/businesses/pending          (admin)
GET    /api/businesses/:id
POST   /api/businesses                  (business)
PATCH  /api/businesses/:id              (business, own)
PATCH  /api/businesses/:id/approve      (admin)
PATCH  /api/businesses/:id/feature      (admin)
POST   /api/businesses/:id/media        (business, own)
DELETE /api/businesses/:id/media/:mediaId (business, own)

GET    /api/requests                    (any logged-in user)
GET    /api/requests/mine               (consumer)
GET    /api/requests/:id
POST   /api/requests                    (consumer)
PATCH  /api/requests/:id/close          (consumer, own)
POST   /api/requests/:requestId/offers  (business)
PATCH  /api/offers/:id                  (decline)

GET    /api/reviews/business/:businessId
POST   /api/reviews

GET    /api/occasions
GET    /api/occasions/:id/bundle?area=
```

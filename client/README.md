# Local Market — Client Setup

## 1. Copy these files into your existing `client/` folder
Overwrite `src/App.jsx`. Add `src/api/`, `src/context/`, `src/components/`, `src/pages/`, `src/styles/`.
Delete/ignore the default `src/pages/PostRequest.jsx` and `src/pages/Login.jsx` you made in Stage 6 -- these replace them.

## 2. Install the one new package
```bash
npm install react-router-dom
```

## 3. Add the fonts to `index.html`
In `client/index.html`, inside `<head>`, add:
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Alfa+Slab+One&family=Work+Sans:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet">
```

## 4. Run it
```bash
npm run dev
```
Make sure the server (Express) is also running at the same time -- the client calls `http://localhost:5000/api` directly (see `src/api/client.js`).

## How auth works end-to-end
1. `Login.jsx` calls `/api/auth/signup` or `/api/auth/login`
2. The returned JWT is stored in `localStorage` (key `lm_token`), and the user object in `lm_user`
3. `src/api/client.js` automatically attaches `Authorization: Bearer <token>` to every request after that
4. `AuthContext` holds the current user in memory so the Navbar and route guards know who's logged in and what role they have
5. `ProtectedRoute` redirects if you're not logged in or don't have the right role -- but remember, this is UX only. The real security check is `requireRole()` on the server. Never trust the frontend alone.

## Page-to-route map
```
/                -> Browse (public)
/business/:id    -> Business Profile (public)
/occasions       -> Occasion Bundles (public)
/login           -> Login / Signup

/post            -> Post a Request       (consumer only)
/my-requests     -> My Requests + Offers (consumer only)

/dashboard       -> Business Dashboard   (business only)
/open-requests   -> Open Requests        (business only)

/admin           -> Admin Dashboard      (admin only) -- has a "View as Customer" button
```

## What's new in this update (items 1-11 from the improvements list)
1. **Live-ish refresh** — Browse, Admin Approvals, and Admin All Businesses refetch when the browser tab regains focus (not true real-time, but catches most "I changed it in another tab" cases)
2. **Image/video preview before upload** — Business Dashboard shows a preview before you click Upload
3. **Delete/reorder gallery media** — ✕ to remove, ◀ ▶ to reorder, right on the Business Dashboard
4. **Change category after signup** — now editable on the Business Dashboard, validated server-side against active categories
5. **Edit/delete a request** — My Requests now has Edit/Delete buttons, only while the request is still open
6. **Pagination** — Browse and Open Requests now use "Load More" instead of loading everything at once
7. **Form validation** — budget min/max checked both client- and server-side; WhatsApp number format checked
8. **Review authenticity** — reviews now require picking a real closed request with an accepted offer from that business; the "Leave a Review" button won't even show if you don't have one
9. **Report/flag** — a "Report" link on Business Profile, and a new Reports tab in Admin to resolve/dismiss them
10. **Email verification** — signup no longer logs you in immediately; check the **server terminal** for the placeholder verification link (no real email service wired up yet), click it, then log in
11. **Rate limiting** — 10 attempts per 15 minutes per IP on all `/api/auth/*` routes

## Setup for this update
```bash
npm install react-router-dom
```
(same as before — no new frontend packages this time, just new/changed files)

Files changed/added: `App.jsx`, `context/AuthContext.jsx`, `pages/Browse.jsx`, `pages/OpenRequests.jsx`, `pages/MyRequests.jsx`, `pages/PostRequest.jsx`, `pages/BusinessDashboard.jsx`, `pages/BusinessProfile.jsx`, `pages/AdminDashboard.jsx`, `pages/Login.jsx`, `pages/VerifyEmail.jsx` (new).

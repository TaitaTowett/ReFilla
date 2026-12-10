# ReFilla

**ReFilla connects customers with nearby LPG suppliers so they can compare cylinder brands, refill prices and sizes, request delivery and follow their order.**

GitHub Pages: <https://taitatowett.github.io/ReFilla/>

Repository: <https://github.com/TaitaTowett/ReFilla>

## Preview

This is an installable, Android-friendly progressive web app. On Android, open the Pages URL in Chrome and choose **Install app** or **Add to Home screen**. It includes neighbourhood search, LPG brand filters, 6 kg, 13 kg and 25 kg listings, supplier profile drafts, sample customer orders, and local order-reference lookup. The starter supplier cards are illustrative sample data; confirm availability, prices and delivery terms with a supplier. The service worker caches the app shell for offline launch; live supplier availability and delivery updates still require an internet connection.

Order references and supplier listing drafts are stored in the visitor's browser with `localStorage`; the preview does not ask for customer contact/address details or supplier phone numbers. Drafts are not sent to a supplier, shared across devices, or backed up. The tracking view reports only the state of this local preview; it is not live driver tracking.

## Run locally

Open `index.html` in a browser, or serve this folder with any static file server. No build step or package install is required.

## Publish with GitHub Pages

The repository workflow in `.github/workflows/pages.yml` publishes the repository root on pushes to `main`. In the GitHub repository, enable **Settings → Pages → Build and deployment → GitHub Actions**. Once the first workflow run succeeds, the site is available at:

<https://taitatowett.github.io/ReFilla/>

If the repository uses a different default branch, update the workflow branch filter.

## Production architecture and security

The page applies a restrictive Content Security Policy, loads JavaScript only from this site, escapes supplier text before rendering it, validates browser-stored listing/order data against allowed fields and limits, caps local preview records, and removes order data saved by an older demo version. Browser storage is still user-controlled and is not a trusted database. These measures reduce common browser-side risks but cannot guarantee that a website is immune to attacks.

GitHub Pages is a static host; it cannot provide private authentication, server-side authorization, rate limiting, or payment verification. Before handling real orders or supplier subscriptions, add a trusted HTTPS API and database, sign-in, role-based access for customers and verified suppliers, server-side input validation, rate limits, audit logs, order status events, and a privacy/retention policy. Do not put M-PESA Daraja credentials, access tokens, database credentials, or signing secrets in browser code or GitHub Pages. Keep them in a server-side secret manager and validate payment callbacks before activating a supplier subscription. Confirm payment from a signed provider callback, never from the browser's claim alone. Protect endpoints against unauthorized access, replay, spam, and cross-site request forgery where cookie sessions are used.

Geolocation is requested only after the visitor presses the location button and the browser asks for permission. The prototype uses it to display coordinates locally; it does not send them to a server. No analytics or third party tracking scripts are included. Google Fonts are loaded from Google when the browser has network access; system fallbacks are provided.

## Customization

- Edit `app.js` to connect an API or update the illustrative supplier data.
- Edit `styles.css` to customize the legacy paper, forest green and flame orange theme.
- The ReFilla flame mark is `assets/refilla-mark.svg`.

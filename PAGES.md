# SiteIntel on Cloudflare Pages

Use the frontend repository as the Pages project root. Install with `npm ci`, build with `npm run build` and publish `dist`. Always rebuild for the intended origin. The build generates static HTML for marketing routes and a separate noindex shell for account and demo routes.

## Configuration

- Set `VITE_SITE_URL` to the canonical HTTPS origin. The publisher falls back to `CF_PAGES_URL` on Pages. Local builds without either omit the sitemap.
- Set `VITE_APP_PROXY=true` to keep the app on same-origin API paths when adding a custom domain. Pages subdomains already do this.
- Set `VITE_SUPPORT_EMAIL` to the approved public support address. Review the privacy, terms and refund copy in `src/features/public/content.js` before launch.
- Set the Pages runtime variable `API_ORIGIN` to the HTTPS backend origin without a path. Keep Razorpay, Google credentials and signing keys only on the backend.
- Include each deployed origin in backend `FRONTEND_ORIGINS` and the comma-separated backend `SEO_FRONTEND_ORIGIN` value. Each origin must proxy `/v1` to the backend. Register each origin's `/v1/seo/oauth2callback` URL as an authorized redirect URI in the Google OAuth client. Check the public tracker origin in `ANALYTICS_SERVER_URL`.

The Pages worker forwards /v1, /api/site-audit and /socket.io to the configured origin. Test session cookie delivery, OAuth redirects, event streams and socket polling on a staging deployment. Keep preview deployments isolated from production customer data. Verify direct refreshes on /demo/audit/scan-2/lighthouse/mobile, /analytics and /products/seo-reports.

## Demo routes

The demo uses its own document and router basename. Use ordinary anchors when entering or leaving /demo. The demo renders production report components without an authenticated provider. Keep new API methods isolated from the demo.


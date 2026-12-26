# SiteIntel on Cloudflare Pages

Use the frontend repository as the Pages project root. Install with `npm ci`, build with `npm run build` and publish `dist`. Always rebuild for the intended origin. The build generates static HTML for marketing routes and a separate noindex shell for account and demo routes.

## Configuration

- Set `VITE_SITE_URL` to the canonical HTTPS origin. The publisher falls back to `CF_PAGES_URL` on Pages. Local builds without either omit the sitemap.
- Set `VITE_APP_PROXY=true` to keep the app on same-origin API paths when adding a custom domain. Pages subdomains already do this.
- Set `VITE_SUPPORT_EMAIL` to the approved public support address. Review the privacy, terms and refund copy in `src/features/public/content.js` before launch.
- Set the Pages runtime variable `API_ORIGIN` to the HTTPS backend origin without a path. Keep Razorpay, Google credentials and signing keys only on the backend.
- Allow the deployed origin in backend `FRONTEND_ORIGINS`. Set `SEO_FRONTEND_ORIGIN` and register the same frontend origin plus `/v1/seo/oauth2callback` as `GOOGLE_GSC_REDIRECT_URI` in the backend and Google console. Check the public tracker origin in `ANALYTICS_SERVER_URL`.

The Pages worker forwards /v1, /api/site-audit and /socket.io to the configured origin. Test session cookie delivery, OAuth redirects, event streams and socket polling on a staging deployment. Keep preview deployments isolated from production customer data. Verify direct refreshes on /demo/audit/scan-2/lighthouse/mobile, /analytics and /products/seo-reports.

## Local checks

Run `node --test --test-isolation=none src/features/demo/*.test.js` with Node 24 or newer. From the sibling backend after building the frontend, run `npm run test:billing`, `npm run test:billing:browser` and `node scripts/public-browser.mjs`. Set CHROME_PATH if Chrome is installed outside the default Windows location. The browser checks intercept network calls and use local sample responses.

The demo uses its own document and router basename. Use ordinary anchors when entering or leaving /demo. The demo renders production report components without an authenticated provider. Keep new API methods isolated from the demo, and add coverage to the browser interception test.


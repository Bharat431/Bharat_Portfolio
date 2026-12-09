# Deploying this portfolio

The site is a Next.js 16 App Router project with no API routes, database, or
server-only secrets. Everything renders statically, so it can be hosted on a
free tier without any backend provisioning.

## Netlify (recommended)

Netlify detects Next.js automatically and runs it through the OpenNext adapter.
`netlify.toml` only makes the build settings explicit:

- Build command: `npm run build`
- Publish directory: `.next`
- Node version: `22` (Next.js 16 requires Node.js >= 20.9)

### Deploy from the dashboard

1. Open <https://app.netlify.com/start> and import `Bharat431/Bharat_Portfolio`.
2. Netlify should auto-detect **Next.js**. If prompted, confirm:
   - Build command: `npm run build`
   - Publish directory: `.next`
3. Environment variables: **none required** — leave the form empty.
4. Click **Deploy**. You get `https://<site>.netlify.app` plus Deploy Previews
   for pull requests.

The Next.js adapter installs automatically; do not pin
`@netlify/plugin-nextjs`. `next.config.ts` still supplies the
Content-Security-Policy, cache headers, and `next/image` AVIF/WebP settings, and
the adapter applies them in production.

### Custom domain

Add it under **Site configuration → Domain management → Add a domain**. The
custom domain is free; only the registrar may charge for the name itself.

### CLI alternative

```bash
npm i -g netlify-cli
netlify login
netlify init
netlify deploy --build --prod
```

`netlify init` links the repository to a Netlify site. `netlify deploy --build`
creates a draft deploy; add `--prod` to publish it. The CLI writes local state
to `.netlify/`, which is already git-ignored.

### Plan notes

- The free plan is enough for a static portfolio; check the current bandwidth
  and build-minute limits before relying on exact quotas.
- There are no server-only secrets or persistent functions, so there is nothing
  that can cold-start.

## Static export fallback (Netlify / Cloudflare Pages / GitHub Pages)

Because there are no server features, the app can be exported to plain HTML and
hosted anywhere with unlimited bandwidth. Only do this if you move off the
Netlify Next.js runtime:

1. Set `output: "export"` in `next.config.ts`.
2. Set `images: { unoptimized: true }` (static export cannot run the image
   optimizer), then pre-compress the PNGs in `public/images`.
3. `headers()` is ignored by static export. Move the CSP and cache rules from
   `next.config.ts` into `public/_headers` (Netlify and Cloudflare Pages read
   that file).
4. Run `npm run build`; the site is written to `out/`.

For GitHub Pages under a project path, also set `basePath` / `assetPrefix` to
`/Bharat_Portfolio`. The `*.github.io` root or a custom domain needs no
`basePath`.

## Verification before deploying

```bash
npm run typecheck
npm run lint
npm run build
```

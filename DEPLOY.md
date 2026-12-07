# Deploying this portfolio

The site is a Next.js 16 App Router project with no API routes, database, or
server-only secrets. Everything renders statically, so it can be hosted on a
free tier without any backend provisioning.

## Vercel (recommended)

Free Hobby plan, zero configuration:

1. Open <https://vercel.com/new> and import `Bharat431/Bharat_Portfolio`.
2. Framework preset: **Next.js** (auto-detected; `vercel.json` pins it).
3. Build command: `npm run build` (already set in `package.json`).
4. Environment variables: **none required** — leave the form empty.
5. Click **Deploy**. You get `https://<project>.vercel.app` plus a preview URL
   for every pushed commit.

`next.config.ts` already supplies the Content-Security-Policy, cache headers,
and `next/image` AVIF/WebP settings; Vercel applies them as real HTTP headers.

### Custom domain

Add it under **Project → Settings → Domains**. The custom domain is free; only
the registrar may charge for the name itself.

### CLI alternative

```bash
npm i -g vercel
vercel          # preview deployment
vercel --prod   # production deployment
```

### Hobby plan notes

- Licensed for personal / non-commercial use — a portfolio qualifies.
- ~100 GB/month bandwidth on fair use. Current `public/` payload is ~5.4 MB and
  `next/image` serves compressed AVIF/WebP, so this is not a concern.
- No serverless functions are used, so there is nothing that can cold-start.

## Static export fallback (Cloudflare Pages / GitHub Pages)

Because there are no server features, the app can be exported to plain HTML and
hosted anywhere with unlimited bandwidth. Only do this if you leave Vercel:

1. Set `output: "export"` in `next.config.ts`.
2. Set `images: { unoptimized: true }` (static export cannot run the image
   optimizer), then pre-compress the PNGs in `public/images`.
3. `headers()` is ignored by static export. Move the CSP and cache rules from
   `next.config.ts` into `public/_headers` (Cloudflare Pages reads that file).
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

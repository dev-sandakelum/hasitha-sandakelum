This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Search indexing

`SITE_URL` sets the canonical origin for the portfolio, blog, sharing metadata and sitemap. It defaults to `https://hasithasandakelum.tech`. Keep this value consistent across deployments. To verify ownership, set the optional `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` variables to the verification meta tag content values before building.

The sitemap at `/sitemap.xml` lists the homepage, blog index pages and published articles. Submit its production URL in Google Search Console and Bing Webmaster Tools after deployment. Each post uses its saved title, summary and cover. When a summary is empty, the first paragraph provides the description. The existing `/blogs?id=...` links remain canonical.

## Blog and speaker image storage

Set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` and `R2_BUCKET_NAME` in `.env.local` and in the deployment's server environment. Use an [R2 S3 API token](https://developers.cloudflare.com/r2/api/tokens/) scoped to the chosen bucket with Object Read & Write access. Keep public bucket access off so draft and unpublished images stay private.

The server derives the S3 endpoint from the account ID. The browser uses the existing site URLs, so `R2_PUBLIC_URL` is unnecessary. R2 handles uploads and reads for blog covers, article images and speaker memories. Supabase holds the records, feedback images and CV. Older images remain readable from Supabase Storage.

## Admin data and synchronization

Localhost, preview and production share live records when they use the same Supabase project and `PERSONALHQ_DATA_KEY`. A confirmed edit or deletion on localhost affects the live records immediately. Keep the data key and `SUPABASE_SECRET_KEY` server-side. Use a separate Supabase project for isolated testing.

Apply the migrations through `20261226152000_admin_sync.sql`. Accounts, projects, sources and the BD4 roster use `private/admin/production/` IDs in `admin_documents`. Preserve that prefix when restoring backups because account encryption depends on it. For a fresh database, seed `private/admin/production/bd4-roster.v1` with the encrypted JSON text from `app/admin/bd4/roster.json` as its payload using the matching data key. The running app reads the roster from Supabase.

Admin reads fresh data on load and when a tab becomes active or reconnects. Tabs on the same origin notify each other after saves. Visible sessions also compare private database revisions every 10 seconds to pick up changes from other devices. Editors keep unfinished changes separate until Save or Publish. Old browser tasks can be imported explicitly from To-do.

Hide keeps a speaker memory in Admin and blocks visitor access until you unhide it. The trash menu offers two actions. Remove from gallery deletes the entry and keeps the files in R2. Delete permanently also deletes the original and thumbnail from R2. If deletion fails, retry it from Admin.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

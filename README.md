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

## Authentication setup

Set these variables in `.env.local` (do not commit their values):

- `MONGODB_URL` — MongoDB connection string used by Better Auth.
- `BETTER_AUTH_SECRET` — secret used to sign authentication data.
- `BETTER_AUTH_URL` — application origin, such as `http://localhost:3000`.
- `MONGODB_DB_NAME` — optional database name override; by default the database
  name from `MONGODB_URL` is used.
- `IMGBB_API_KEY` — ImgBB key used by the server-side avatar upload route. The
  route also supports `NEXT_PUBLIC_IMGBB_API_KEY` for existing local setups.

Registration creates an account with the `donor` role and `active` status.
Email verification and password reset are not enabled. Avatar uploads accept
JPG, PNG, and WebP files up to 5 MB.
After login, users enter `/dashboard`; the page displays the role stored in the
Better Auth user session (`donor`, `volunteer`, or `admin`). To see a changed
MongoDB role, log out and back in so the session is refreshed.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

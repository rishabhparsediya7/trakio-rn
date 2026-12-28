# Trakio website

The public site for [trakio.space](https://trakio.space), built with the Next.js App Router. It includes the home page, Privacy Policy, Terms & Conditions, and a web account deletion flow.

## Run locally

Requires Node 20.9 or newer. From this directory:

```sh
npm install
cp .env.example .env.local
npm run dev
```

Set `TRAKIO_API_URL` in `.env.local` to the base URL of the Trakio backend (no `/api` suffix). The delete account form calls the backend's `/api/account/delete/send-code` and `/api/account/delete/confirm` routes through Next.js route handlers. Use a reachable backend with email delivery configured when testing the full flow. The rest of the site works without this variable.

## Deploy on Vercel

Import the GitHub repository into Vercel and set the project Root Directory to `website`. Select the Next.js framework preset. Use `npm run build` as the build command and leave the output directory at the framework default.

Set `TRAKIO_API_URL` in the Vercel project environment variables to the HTTPS base URL of the Trakio backend. The account deletion form needs the backend and its email delivery to be available. The other pages work without this variable.

Deploy from GitHub. The site requires a Node.js runtime for the account deletion route handlers. Configure the custom domain in the hosting dashboard if needed and verify HTTPS after updating DNS with your domain provider.

Before submitting the app to a store, verify these public URLs in a private browser window:

- `https://trakio.space/privacy` — Google Play and App Store privacy policy URL
- `https://trakio.space/terms` — terms URL for the app
- `https://trakio.space/delete-account` — Google Play account deletion URL

The policy and terms use `parsediyarishabh@gmail.com` as the public contact email. Keep their descriptions aligned with app behavior and have the legal wording reviewed before publication. Update the policy date when you publish a substantive revision.

## Checks

```sh
npm run lint
npm run typecheck
npm run build
```

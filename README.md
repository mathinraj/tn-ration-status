# TN PDS Status

Quick ration shop status checker for Tamil Nadu Public Distribution System (PDS).

Check if your nearest government ration shop (Fair Price Shop) is **online or offline** — in just 3 clicks instead of navigating through multiple pages on [tnpds.gov.in](https://www.tnpds.gov.in).

## Features

- **3-click status check** — District → Taluk → Shop → Status
- **Save favorites** — remembers your shop for instant 0-click checks next time
- **Shop details** — address, contact, operating hours, beneficiary stats
- **Mobile-friendly** — works great on phones
- **No backend needed** — calls TNPDS APIs directly (CORS allowed)

## Tech Stack

- React + Vite
- Deployed on Vercel (static frontend only)

## Development

```bash
npm install
npm run dev
```

## Deploy to Vercel

```bash
npm install -g vercel
vercel
```

Or connect your GitHub repo to [vercel.com](https://vercel.com) for automatic deployments.

## Disclaimer

This is an unofficial tool. Data is fetched directly from the Tamil Nadu PDS portal. Not affiliated with the Government of Tamil Nadu.

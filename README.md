# TokenMeter

An LLM Cost Optimizer web application built with Next.js (App Router), React, TypeScript, Tailwind CSS, and ESLint.

## Tech Stack

- **Framework:** Next.js (App Router)
- **UI:** React, Tailwind CSS
- **Language:** TypeScript
- **Linting:** ESLint (`eslint-config-next`)

## Project Structure

```text
.
├── public/               # Static assets
├── src/
│   ├── app/              # App Router pages, layouts, routes (/ and /calculator)
│   ├── components/       # Reusable UI, layout, and landing page components
│   ├── data/             # Static structured content and configuration data
│   ├── lib/              # Shared utilities and business logic
│   └── types/            # Shared TypeScript interfaces and types
├── tests/                # Automated tests
├── .env.example          # Environment variable template (no secrets)
├── BUILD_LOG.md          # Development progress log
├── LANDING_COPY.md       # Landing page copy reference
└── package.json          # Project dependencies and scripts
```

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a local environment file from the template:

   ```bash
   cp .env.example .env.local
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build the production bundle
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint checks
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)

# Halal Food & Tourist Pricing Survey

Interactive audience survey and live presenter analytics dashboard built with React, Vite, Tailwind CSS, Express, and MongoDB.

## Prerequisites

- Node.js 20+ and npm

## Setup & Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a `.env` file from `.env.example` and set your environment variables:
   - `MONGODB_URI` — MongoDB Atlas connection string
   - `ADMIN_KEY` — Secret key for unlocking Live Results, CSV export, and data reset
3. Start the development server:
   ```bash
   npm run dev
   ```

## Production Build & Start

```bash
npm run lint
npm run build
npm start
```

Set `MONGODB_URI` and `ADMIN_KEY` in your hosting platform's environment variables before deploying.

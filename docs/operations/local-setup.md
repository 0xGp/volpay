# Local setup (placeholder)

1. Copy `.env.example` to `.env` and fill locally (never commit).
2. Start PostgreSQL: `docker compose up -d` (`compose.yaml`, not wired yet).
3. Run the Next.js app (command added when the app is scaffolded, e.g. `npm run dev`).
4. Apply Drizzle migrations when they exist (`db/migrations/`).

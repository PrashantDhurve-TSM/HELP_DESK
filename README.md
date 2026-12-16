# StackMentalist Helpdesk

Complete MERN/TypeScript helpdesk backend with RBAC, ticket workflows, notifications, SLA jobs, attachments, dashboard reports, and seed data. Redis is not used.

## Run locally

1. Copy `helpdesk_be/.env.example` to `helpdesk_be/.env`.
2. Start MongoDB.
3. Install dependencies with `npm install`.
4. Build with `npm run build`.
5. Seed with `npm run seed --workspace=server`.
6. Start API with `npm run start:dev --workspace=server`.
7. Start worker with `npm run worker --workspace=server`.

The API is available at `http://localhost:3000/api/v1`.

For Google Cloud Storage, set `STORAGE_DRIVER=gcs`, `GCS_BUCKET`, and either
`GOOGLE_APPLICATION_CREDENTIALS` or the standard Application Default Credentials.

## Production

Set strong `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values, then run:

```bash
docker compose up --build
```

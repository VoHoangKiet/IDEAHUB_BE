# Discord Admin Sync MVP

MVP đồng bộ realtime message từ Discord sang pipeline xử lý, dùng NestJS cho API/admin và worker riêng để ghi Google Sheets.

## Kiến trúc

- `src/bot.ts`: Discord bot nhận `MESSAGE_CREATE`, forward về ingest API có chữ ký HMAC.
- `src/main.ts` + `src/modules/*`: NestJS API server (auth, ingest, admin, health/metrics).
- `src/worker.ts`: Worker polling `sync_jobs`, ghi Google Sheets, retry exponential backoff.
- `src/schema.sql`: DB schema cho RBAC, configs, messages_raw, sync_jobs, audit_logs.
- `docs/ARCHITECTURE.md`: tài liệu module architecture chi tiết.

## Yêu cầu

- Node.js 20+
- PostgreSQL 16+ (hoặc chạy bằng `docker-compose`)
- Discord bot token
- Google service account (nếu bật ghi Sheets thật)

## Khởi chạy nhanh

1. Cài dependencies:
   - `npm install`
2. Khởi động PostgreSQL:
   - `docker compose up -d`
3. Tạo env:
   - `cp .env.example .env`
4. Migrate schema:
   - `npm run migrate`
5. Chạy server NestJS:
   - `npm run dev:server`
6. Chạy worker:
   - `npm run dev:worker`
7. Chạy bot:
   - `npm run dev:bot`

## API base URL

- `http://localhost:4000`

## Endpoints chính

- `POST /api/auth/seed-owner`
- `POST /api/auth/login`
- `POST /api/ingest/discord/message` (header `x-bot-signature`)
- `GET /api/admin/connections`
- `POST /api/admin/connections/guild`
- `POST /api/admin/connections/channel`
- `GET /api/admin/dashboard`
- `GET /api/admin/logs`
- `POST /api/admin/logs/retry/:jobId`
- `POST /api/admin/users` (owner only)
- `GET /health`
- `GET /metrics`

## Bảo mật & vận hành checklist

- Không hardcode token; dùng `.env`/secret manager.
- Xoay `BOT_INGEST_SHARED_SECRET` định kỳ.
- Đặt reverse proxy + TLS cho môi trường production.
- Rate limit đã bật bằng `@nestjs/throttler` ở `AppModule`.
- Theo dõi `GET /metrics` cho ingest accepted/rejected và worker success/failed.
- Dùng `audit_logs` để truy vết thao tác admin và lỗi sync.
# IDEAHUB_BE

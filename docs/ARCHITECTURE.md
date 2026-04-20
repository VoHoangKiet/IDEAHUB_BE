# NestJS Module Architecture

## Module map

- `AppModule`
  - Composition root của API service.
  - Nạp các feature module và global throttling.
- `DatabaseModule` (global)
  - Cung cấp `DatabaseService` (PostgreSQL pool + query helper).
- `CoreModule` (global)
  - Chứa service dùng chung:
    - `AuditService`
    - `MetricsService`
    - `MessageService`
    - `SheetsService`
- `AuthModule`
  - `AuthController` (`/api/auth/*`)
  - `AuthService` (seed owner, login, JWT payload)
- `IngestModule`
  - `IngestController` (`/api/ingest/discord/message`)
  - Validate chữ ký HMAC + gọi `MessageService` ingest idempotent
- `AdminModule`
  - `AdminController` (`/api/admin/*`)
  - Dùng `JwtAuthGuard` + `RolesGuard` + `@Roles(...)` cho RBAC
- `HealthController`
  - `GET /health`
  - `GET /metrics`

## Runtime components

- `src/main.ts`
  - Bootstrap Nest app
  - Global validation pipe (whitelist + transform + forbid unknown fields)
  - `helmet` + CORS
- `src/worker.ts`
  - Background worker polling `sync_jobs`
  - Retry with exponential backoff
- `src/bot.ts`
  - Discord Gateway listener (`MESSAGE_CREATE`)
  - Forward event sang ingest API bằng HMAC header

## Configuration layers

- `src/common/config/env.ts`
  - Single source of truth cho toàn bộ env vars bằng `zod`
  - Ép kiểu và default value cho app/api/worker/security
- `.env.example`
  - Bộ cấu hình mẫu đầy đủ cho local dev

## Security baseline

- JWT auth guard cho admin APIs
- Role guard cho `owner/admin/viewer`
- HMAC verification cho ingest endpoint
- Rate limiting qua `ThrottlerModule`
- `helmet` headers + CORS policy

## Suggested next refactor

- Tách `worker` thành Nest standalone app/module để dùng DI và schedule module.
- Tách `discord bot` thành app độc lập trong `src/apps/bot`.
- Bổ sung `ConfigModule` + typed config tokens nếu muốn injection theo domain.

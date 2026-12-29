# پنل مدیریت مشتریان و سرویس‌های ابری

این پروژه تمرین مصاحبه Full Stack است و **هنوز در حال توسعه است**. مرجع محدوده و پذیرش، [PROJECT_CHECKLIST.md](PROJECT_CHECKLIST.md) است؛ موارد بدون تیک تکمیل‌شده محسوب نمی‌شوند. پیش‌نمایش موقت با داده ساختگی اجرا شده و برای داده واقعی یا production نیست.

## اجزا

- رابط فارسی راست‌به‌چپ: Next.js، TypeScript و TanStack Query.
- API و منطق اصلی: Django و Django REST Framework؛ PostgreSQL.
- سرویس مستقل Go برای liveness و خواندن وضعیت سرویس مجاز.
- صفحه PHP برای اطلاعات مشتری، سرویس و تغییر وضعیت.
- Caddy و Docker Compose برای یک origin و راه‌اندازی هماهنگ.

جزئیات در [معماری](docs/architecture.md)، [دیتابیس](docs/database.md)، [API](docs/api.md)، [تصمیم‌ها](docs/decisions.md) و [عیب‌یابی](docs/runbook.md) هستند.

## اجرای آزمایشی محلی

پیش‌نیاز: Docker و Docker Compose و دسترسی اینترنت برای دریافت imageها و packageها. از ریشه مخزن:

```bash
docker compose up --build
```

برنامه در `http://localhost:8080` در دسترس قرار می‌گیرد. مهاجرت و ساخت داده دمو به‌صورت خودکار انجام می‌شوند. حساب مدیر محلی `admin@example.test` و رمز محلی `local-demo-change-me` است. مشتری‌های آزمایشی `customer1@example.test` و `customer2@example.test` با همین رمز محلی ایجاد می‌شوند. این مقادیر فقط برای داده ساختگی روی سیستم محلی هستند. اجرای مجدد seed، حساب موجود را بازنویسی نمی‌کند.

| نشانی محلی | کاربرد |
| --- | --- |
| `/login` | ورود به رابط اصلی |
| `/customers` | فهرست مشتریان برای مدیر |
| `/api/v1/` | پیشوند API |
| `/api/v1/schema.json` | OpenAPI برای کاربر واردشده |
| `/health` | liveness سرویس Go |
| `/php/?id=1` | صفحه PHP برای مشتری دارای مجوز |

پورت پیش‌فرض فقط روی `127.0.0.1` bind می‌شود. `.env.example` حاوی مقادیر محلی است؛ قبل از دسترسی خارج از سیستم و هر استقرار واقعی، secretهای مستقل، TLS، میزبان مجاز و سیاست امنیتی لازم است. پیش‌نمایش سرور تنظیمات و رمز جداگانه دارد.

برای توقف، `docker compose down` را اجرا کنید. **`docker compose down -v` داده‌های volume دمو را حذف می‌کند.** برای دیدن گزارش‌ها `docker compose logs` و برای وضعیت سرویس‌ها `docker compose ps` استفاده کنید.

## تست

در CI، Django روی SQLite تست می‌شود و تست‌های Go، build فرانت، syntax PHP، ساخت Compose و smoke test با PostgreSQL اجرا می‌شوند. نتایج و محدودیت هر اجرا در چک‌لیست ثبت شده است. تست‌ها تمام معیارهای پذیرش، امنیت production و تجربه کامل مرورگر را اثبات نمی‌کنند.

```bash
# پس از نصب وابستگی‌های backend در محیط مناسب
cd backend
DJANGO_SETTINGS_MODULE=config.test_settings python manage.py test core.tests

# در محیط دارای Go
cd ../health-service
go test ./...

# در محیط دارای Node.js
cd ../frontend
npm ci && npm test && npm run build
```

در محیط دارای Docker، پس از بالا آمدن برنامه از ریشه مخزن می‌توان `bash scripts/smoke-compose.sh` را اجرا کرد. این اسکریپت داده دمو را تغییر می‌دهد و برای دیتابیس واقعی مناسب نیست.

## استفاده از AI

از ChatGPT/Codex برای تحلیل سناریو، طراحی، نوشتن و بازبینی اولیه کد، تست و مستندات استفاده شده است. مسئولیت بررسی، اجرای تست و توانایی توضیح کد برای تحویل و دفاع بر عهده توسعه‌دهنده است.

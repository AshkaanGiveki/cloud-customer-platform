# API فعلی

پیشوند `/api/v1/` است. داده‌ها JSON و تاریخ‌ها ISO 8601 هستند. نشست مرورگر با cookie انجام می‌شود. پیش از ورود یا عملیات تغییردهنده، `GET /auth/csrf/` را دریافت و مقدار cookie `csrftoken` را در header `X-CSRFToken` ارسال کنید؛ cookie نشست نیز باید به همان origin ارسال شود. schema خودکار OpenAPI در `/api/v1/schema.json` و Swagger UI در `/api/v1/docs/` برای کاربران واردشده در دسترس است. پاسخ‌های خطا علاوه بر جزئیات سازگار قبلی، `code`، `message`، `details` و `request_id` دارند و header `X-Request-ID` برای correlation روی تمام پاسخ‌ها تنظیم می‌شود. ورود ناموفق برای هر IP/email پس از پنج تلاش در بازه ۱۵ دقیقه با 429 محدود می‌شود؛ در چند instance باید cache مشترک استفاده شود.

| متد و مسیر | نقش مجاز | کاربرد |
| --- | --- | --- |
| GET /auth/csrf/ | عمومی | دریافت cookie ضد CSRF |
| POST /auth/login/ | عمومی با CSRF | ورود با email و password |
| GET /auth/me/ | واردشده | حساب و نقش فعلی |
| POST /auth/logout/ | واردشده با CSRF | خروج |
| GET/POST /customers/ | مدیر | فهرست و ثبت مشتری |
| GET /customers/{id}/ | مدیر یا مالک | اطلاعات مشتری |
| GET /customers/{id}/services/ | مدیر یا مالک | سرویس‌های مشتری |
| POST /customers/{id}/services/ | مدیر | ثبت سرویس |
| GET /services/ | مدیر | فهرست سرویس‌ها |
| GET /services/{id}/ | مدیر یا مالک | جزئیات سرویس |
| PATCH /services/{id}/status/ | مدیر | تغییر وضعیت با `{"status":"active"}` یا `{"status":"suspended"}` |
| GET /services/{id}/status-history/ | مدیر یا مالک | تاریخچه وضعیت |

فهرست‌ها ساختار `count`، `next`، `previous` و `results` دارند. جست‌وجو، فیلتر و مرتب‌سازی در مسیرهای مربوط پیاده‌سازی شده‌اند. `page_size` حداکثر ۱۰۰ است. `customer_id` در body ثبت سرویس رد می‌شود و مالک از URL تعیین می‌شود.

Go: `GET /health` سلامت خود فرایند را گزارش می‌کند. `GET /health?service_id=...` با cookie معتبر وضعیت ثبت‌شده سرویس مجاز را می‌دهد. خطای شناسه `400`، عدم ورود `401`، عدم دسترسی یا عدم وجود بر اساس پاسخ Django و اختلال upstream `502` است. شکل خطاها در حال حاضر در تمام APIها کاملاً یکپارچه نیست و جزو کارهای باقی‌مانده است.

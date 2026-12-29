# دیتابیس

مدل‌ها و constraintهای اجرایی در `backend/core/models.py` و migration اولیه‌اند. PostgreSQL پایگاه اصلی است. آزمون‌های واحد Django از SQLite مجزا استفاده می‌کنند و جایگزین تست محدودیت‌ها و همزمانی PostgreSQL نیستند.

| موجودیت | فیلدهای اصلی | رابطه |
| --- | --- | --- |
| User | id، email، password هش‌شده، role، is_active، is_staff، is_superuser، last_login، created_at، updated_at و فیلدهای Django | یک حساب حداکثر به یک مشتری متصل است |
| Customer | id، user اختیاری، full_name، email، phone، created_at، updated_at | هر مشتری صفر یا چند سرویس دارد |
| Service | id، customer، name، service_type، status، created_at، updated_at | هر سرویس دقیقاً یک مشتری دارد |
| ServiceStatusHistory | id، service، changed_by اختیاری، previous_status، new_status، changed_at | هر تغییر واقعی وضعیت یک تاریخچه دارد |

شناسه‌ها `BigAutoField` هستند. نام و شماره تلفن به ترتیب حداکثر ۱۵۰ و ۳۰ کاراکترند. ایمیل تا ۲۵۴ کاراکتر است و با constraint بدون حساسیت به حروف یکتا می‌شود. status فقط `active`/`suspended` و نوع `vps`/`cloud_server`/`other` است. برای service/customer و تاریخچه/زمان، ایندکس تعریف شده است. حذف مشتریِ دارای سرویس با `PROTECT` مسدود می‌شود.

برای مقیاس ۱۰۰هزار مشتری: صفحه‌بندی و فیلتر سمت دیتابیس، بررسی query count، اجتناب از N+1، تحلیل `EXPLAIN ANALYZE` روی داده واقعی، اندازه‌گیری زمان پاسخ و ایندکس بر اساس الگوی درخواست لازم است. cursor pagination و cache تنها پس از اندازه‌گیری انتخاب می‌شوند؛ load test ۱۰۰هزار رکورد هنوز اجرا نشده است.

# اتصال رایگان سرور به APK (Render)

این پروژه بک‌اند Express دارد و APK برای ورود/پنل‌ها به API نیاز دارد. ساده‌ترین روش رایگان: Deploy کردن همین پروژه روی Render و دادن URL آن به build موبایل.

## ۱) آماده‌سازی
- سورس پروژه را روی GitHub بگذارید (ریپو خصوصی هم OK).
- `DATABASE_URL` همان Supabase Session Pooler شماست.
- در کد، CORS و `VITE_API_BASE_URL` آماده شده‌اند.

## ۲) ساخت سرویس روی Render (رایگان)
1. وارد https://render.com شوید و با GitHub لاگین کنید.
2. **New +** → **Web Service** → ریپوی پروژه را انتخاب کنید.
3. تنظیمات:
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm run start`
   - **Instance Type:** Free
4. Environment Variables:
   - `DATABASE_URL` = رشته اتصال Supabase (همانی که قبلاً استفاده کردید)
   - `DATABASE_SSL` = `true`
   - `NODE_ENV` = `production`
   - `CORS_ORIGIN` = `https://localhost,capacitor://localhost,http://localhost`
5. Deploy را بزنید. بعد از Deploy یک URL می‌گیرید مثل:
   `https://sarzamin-danesh-api.onrender.com`
6. تست سلامت:
   `https://YOUR-URL.onrender.com/api/health` باید `{"ok":true,...}` بدهد.

## ۳) ساخت APK با آدرس سرور
در PowerShell روی همین سیستم:

```powershell
cd C:\Users\Administrator\Desktop\mohaamad\sarzamindaneshamozan
$env:VITE_API_BASE_URL="https://YOUR-URL.onrender.com"
npm run build:mobile
npx cap sync android
cd android
$env:JAVA_HOME='C:\Android\jdk21\jdk-21.0.13+9'
$env:ANDROID_HOME='C:\Android\Sdk'
.\gradlew.bat assembleRelease
```

خروجی APK:
`android\app\build\outputs\apk\release\app-release.apk`

## نکات مهم پلن رایگان Render
- سرویس Free ممکن است بعد از مدتی بی‌کاری **sleep** شود؛ اولین درخواست بعدی ممکن است ۳۰-۶۰ ثانیه طول بکشد.
- برای استفاده دائمی/انتشار جدی، بهتر است پلن پولی یا هاست همیشه‌روشن استفاده کنید.
- `DATABASE_URL` را فقط در Environment Variables سرور بگذارید، داخل APK/فرانت قرار ندهید.
- اگر دامنه وب جداگانه دارید، آن را به `CORS_ORIGIN` اضافه کنید. برای APK معمولاً همین مقادیر localhost/capacitor کافی است.
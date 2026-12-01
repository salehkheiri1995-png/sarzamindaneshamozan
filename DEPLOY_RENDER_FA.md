# راهنمای Deploy رایگان روی Render (برای وصل شدن APK)

این پروژه یک بک‌اند Express دارد. APK بدون سرور عمومی نمی‌تواند وارد پنل‌ها شود. با Render (پلن Free) می‌توانید رایگان deploy کنید.

## 0) چیزهایی که لازم دارید
- حساب **GitHub**
- حساب **Render** (با GitHub لاگین کنید)
- مقدار `DATABASE_URL` از Supabase (Session Pooler، پورت 5432)

> امنیت: پسورد دیتابیس را در چت/اسکرین‌شات منتشر نکنید. اگر قبلاً جایی فرستادید، بعد از deploy در Supabase پسورد DB را Reset کنید و مقدار جدید را در Render بگذارید.

## 1) آماده‌سازی پروژه (من انجام داده‌ام)
- `render.yaml` آماده است (build/start/env/healthCheck).
- `.npmrc` با `legacy-peer-deps=true` اضافه شده تا نصب در Render گیر نکند.
- CORS در `server.ts` برای اپ Capacitor آماده است.
- `VITE_API_BASE_URL` در فرانت آماده است.

## 2) آپلود پروژه در GitHub
### اگر Git نصب دارید:
```powershell
cd C:\Users\Administrator\Desktop\mohaamad\sarzamindaneshamozan
git init
git add .
git commit -m "Prepare for Render deploy"
git branch -M main
git remote add origin https://github.com/<USERNAME>/<REPO>.git
git push -u origin main
```

### اگر Git ندارید (ساده):
1. در GitHub یک repo جدید بسازید (Private OK).
2. در صفحه repo روی **uploading an existing file** بزنید.
3. فایل‌های پروژه را drag & drop کنید.

**آپلود نکنید / نباید لو برود:**
- `node_modules/`
- `.env`
- `android-keystore-password.txt`
- `android/keystore.properties`
- `android/app/*.keystore` یا `*.jks`
- پوشه‌های بزرگ build خروجی مثل `dist/` لازم نیست (ولی ضرر هم ندارد)

این‌ها در `.gitignore` هستند.

## 3) ساخت سرویس در Render
1. وارد https://dashboard.render.com شوید.
2. **New +** → **Blueprint** (اگر `render.yaml` را دید) یا **Web Service**.
3. اگر **Web Service** دستی انتخاب کردید، این مقادیر را بزنید:

| فیلد | مقدار |
|---|---|
| Name | `sarzamin-danesh-api` (یا هر اسم) |
| Runtime | `Node` |
| Branch | `main` |
| Build Command | `npm install --legacy-peer-deps` |
| Start Command | `npm run start` |
| Instance Type | `Free` |
| Health Check Path | `/api/health` |

## 4) Environment Variables در Render
در بخش **Environment** این‌ها را اضافه کنید:

| Key | Value |
|---|---|
| `DATABASE_URL` | `postgresql://postgres.xibwvqfysstgoctrkzis:YOUR_PASSWORD@aws-1-ap-northeast-1.pooler.supabase.com:5432/postgres` |
| `DATABASE_SSL` | `true` |
| `NODE_ENV` | `production` |
| `CORS_ORIGIN` | `https://localhost,capacitor://localhost,http://localhost` |

- `DATABASE_URL` را از Supabase → Connect → **Session pooler** بگیرید.
- مقدار واقعی پسورد را خودتان در Render وارد کنید (در چت نفرستید).

## 5) Deploy و تست
1. روی **Deploy** بزنید.
2. لاگ را ببینید تا `Build successful` و سرویس `Live` شود.
3. URL سرویس را کپی کنید، مثلاً:
   - `https://sarzamin-danesh-api.onrender.com`
4. تست سلامت در مرورگر:
   - `https://YOUR-URL.onrender.com/api/health`
   - باید چیزی مثل `{"ok":true,"status":"healthy","db":"connected",...}` بدهد.

اگر `db":"disconnected"` بود، معمولاً `DATABASE_URL` یا پسورد/SSL مشکل دارد.

## 6) ساخت APK با URL رایگان Render
بعد از گرفتن URL، در PowerShell همین سیستم:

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
`C:\Users\Administrator\Desktop\mohaamad\sarzamindaneshamozan\android\app\build\outputs\apk\release\app-release.apk`

## 7) بعدش به من چی بدهید؟
فقط **URL نهایی Render** را بفرستید (پسورد نفرستید). من با همان URL یک APK جدید می‌سازم.

## نکات مهم
- **Render Free** ممکن است sleep شود؛ اولین باز شدن اپ ۳۰–۶۰ ثانیه کند باشد.
- APK فقط کلاینت است؛ برای ورود/پنل‌ها سرور باید روشن/در دسترس باشد.
- هوش مصنوعی را فعلاً می‌توانید استفاده نکنید، ولی بک‌اند اصلی لازم است.
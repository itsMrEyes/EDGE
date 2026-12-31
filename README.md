# EDGE — Personal Operating System ⚡

## فارسی 🇮🇷

سلام! 👋 این **EDGE** ـه؛ یه برنامه‌ی شخصی برای اینکه زندگیت رو یه‌جا جمع‌وجور کنی، نه اینکه بین ده تا اپ و نوت و فایل اکسل سرگردون بشی.

### اصلاً به چه دردی می‌خوره؟

EDGE یه **سیستم‌عامل شخصی (Personal Operating System)** ـه؛ یعنی یه داشبورد واحد برای مدیریت روزمره‌ت:

- ✅ **تسک‌ها (Tasks):** کارهات رو بنویس، اولویت بده و تیک بزن.
- 💰 **مالی (Finance):** درآمد و خرجت رو ثبت کن و ببین پولت کجا می‌ره.
- 📈 **عملکرد (Performance):** پیشرفتت رو در طول زمان ببین.
- 🏆 **چالش‌ها (Challenges):** برای خودت چالش بذار و بهش پایبند بمون.
- 📓 **ژورنال (Journal):** هر روز چند خط بنویس و ذهنت رو خالی کن.
- 📊 **گزارش‌ها (Reports):** جمع‌بندی هفته و ماهت رو یه‌جا ببین.

### چرا EDGE؟

- 🔒 **آفلاین و خصوصی:** داده‌هات روی کامپیوتر خودت ذخیره می‌شن (`%APPDATA%\EDGE`)، نه روی سرور یه شرکت غریبه. اکانت و لاگین هم لازم نیست.
- 🪟 **برنامه‌ی واقعی ویندوز:** با Electron ساخته شده؛ یه فایل نصب `.exe` داره، شورت‌کات دسکتاپ و استارت‌منو می‌سازه و مثل بقیه‌ی برنامه‌ها نصب می‌شه.
- 🚀 **بدون نیازمندی اضافه:** روی کامپیوتر مقصد Node.js لازم نیست؛ همه‌چیز داخل خود برنامه‌ست.
- 🧑‍💻 **اپن‌سورس:** کدش اینجاست، بخونش، تغییرش بده، برای خودت شخصی‌سازیش کن.

### دانلود نسخه‌ی آماده (Windows)

از بخش **Releases** همین ریپو، فایل `EDGE-Setup-1.0.0-x64.exe` رو دانلود و نصب کن. همین!

> ⚠️ چون فایل نصب هنوز امضای دیجیتال (code signing) نداره، ممکنه Windows SmartScreen یه هشدار نشون بده. روی **More info → Run anyway** بزن.
>
> داده‌هات با آپدیت یا حذف برنامه پاک نمی‌شن؛ جدا از محل نصب نگه داشته می‌شن.

### اجرای نسخه‌ی توسعه‌دهنده

اگه می‌خوای کد رو خودت اجرا کنی یا تغییر بدی:

```bash
npm install
npm run dev
```

برای ساختن فایل نصب ویندوز (روی کامپیوتر سازنده Node.js 22 یا جدیدتر لازمه):

```bash
npm run dist:win
```

خروجی می‌ره توی `release/EDGE-Setup-1.0.0-x64.exe`.

### با چی ساخته شده؟

React 19 + TanStack Start/Router + Tailwind CSS + Electron + Nitro (سرور داخلی) + PGlite (دیتابیس داخلی).

---

## English 🇬🇧

Hey! 👋 This is **EDGE** — a personal app that keeps your life in one place, instead of scattering it across ten apps, notes, and spreadsheets.

### What is it for?

EDGE is a **Personal Operating System**: one dashboard to run your day-to-day life:

- ✅ **Tasks:** write things down, prioritize, check them off.
- 💰 **Finance:** track income and expenses, see where your money goes.
- 📈 **Performance:** watch your progress over time.
- 🏆 **Challenges:** set challenges for yourself and stick to them.
- 📓 **Journal:** write a few lines a day and clear your head.
- 📊 **Reports:** see your week and month summarized in one place.

### Why EDGE?

- 🔒 **Offline-first & private:** your data lives on your own computer (`%APPDATA%\EDGE`), not on some company's server. No account, no login.
- 🪟 **A real Windows app:** built with Electron; ships as a proper `.exe` installer with Desktop and Start Menu shortcuts.
- 🚀 **Zero extra requirements:** no Node.js needed on the target computer — everything is bundled.
- 🧑‍💻 **Open source:** the code is right here. Read it, tweak it, make it yours.

### Download the ready-made app (Windows)

Grab `EDGE-Setup-1.0.0-x64.exe` from the **Releases** section of this repo and install it. That's it!

> ⚠️ The installer isn't code-signed yet, so Windows SmartScreen may show a warning. Click **More info → Run anyway**.
>
> Your data survives updates and uninstalls — it's stored separately from the install folder.

### Run it as a developer

```bash
npm install
npm run dev
```

To build the Windows installer yourself (Node.js 22+ required on the build machine):

```bash
npm run dist:win
```

The installer lands in `release/EDGE-Setup-1.0.0-x64.exe`.

### Built with

React 19 + TanStack Start/Router + Tailwind CSS + Electron + Nitro (bundled local server) + PGlite (embedded database).

---

ساخته شده با ❤️ توسط متی — Built with ❤️ by Meti

# VayuCloud CLI

ابزار خط فرمان VayuCloud برای ورود به حساب کاربری، مدیریت نشست و استقرار پروژه‌ها.

## پیش‌نیازها

- Node.js نسخه ۱۸ یا بالاتر
- حساب کاربری VayuCloud

## نصب

برای نصب نسخه منتشرشده:

```bash
npm install -g @vayucloud/cli
```

برای بررسی نصب:

```bash
vayu --help
```

## استفاده

### ورود

نام کاربری و رمز عبور را به‌صورت تعاملی وارد کنید:

```bash
vayu login
```

یا آن‌ها را مستقیماً به فرمان بدهید:

```bash
vayu login --username <username> --password <password>
```

### استقرار پروژه

در پوشه‌ی پروژه اجرا کنید تا CLI پروژه را بسته‌بندی و برای سرویس انتخاب‌شده ارسال کند:

```bash
vayu deploy
```

برای تعیین مسیر پروژه یا سرویس:

```bash
vayu deploy --path <project-path> --name <service-name>
```

حجم فایل‌های پروژه پس از فشرده‌سازی نباید بیشتر از ۱۰۰ مگابایت باشد. پوشه‌ها و فایل‌های رایج مانند `node_modules`، `.git`، فایل‌های log و محیط‌های مجازی از بسته‌ی استقرار حذف می‌شوند.

### خروج

برای حذف نشست ذخیره‌شده از این سیستم:

```bash
vayu logout
```

## توسعه

```bash
npm install
npm run build
npm test
```

اجرای CLI محلی پس از build:

```bash
./bin/run.js --help
```

## مجوز

این پروژه تحت مجوز MIT منتشر شده است.

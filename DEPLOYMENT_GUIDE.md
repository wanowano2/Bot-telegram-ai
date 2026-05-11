# 🚀 دليل النشر على خوادم الاستضافة الحقيقية

هذا الدليل يشرح كيفية نشر البوت على خوادم استضافة مختلفة مع ضمان التشغيل المستمر 24/7.

## 🌍 خيارات الاستضافة

### 1️⃣ Railway (الأسهل والأسرع)

#### المميزات:
- ✅ نشر بسيط جداً
- ✅ دعم Docker
- ✅ متابعة تلقائية
- ✅ خطة مجانية متاحة

#### خطوات النشر:

1. **إنشاء حساب:**
   - اذهب إلى [railway.app](https://railway.app)
   - سجل دخول عبر GitHub

2. **ربط المشروع:**
   ```bash
   # رفع المشروع على GitHub أولاً
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/your-username/telegram-bot-ai.git
   git push -u origin main
   ```

3. **النشر على Railway:**
   - اذهب إلى [railway.app/dashboard](https://railway.app/dashboard)
   - اضغط "New Project"
   - اختر "Deploy from GitHub"
   - اختر المستودع الخاص بك
   - اضغط "Deploy"

4. **إضافة متغيرات البيئة:**
   - اذهب إلى "Variables"
   - أضف:
     ```
     TELEGRAM_BOT_TOKEN=your_token
     GROQ_API_KEY=your_key
     NODE_ENV=production
     ```

5. **التحقق من التشغيل:**
   - اذهب إلى "Deployments"
   - تحقق من أن الحالة "Success"

### 2️⃣ Render

#### المميزات:
- ✅ استضافة مجانية
- ✅ دعم Node.js
- ✅ تحديثات تلقائية
- ✅ SSL مجاني

#### خطوات النشر:

1. **إنشاء حساب:**
   - اذهب إلى [render.com](https://render.com)
   - سجل دخول عبر GitHub

2. **إنشاء خدمة جديدة:**
   - اضغط "New +"
   - اختر "Web Service"
   - اختر المستودع الخاص بك

3. **الإعدادات:**
   - **Name:** telegram-bot-ai
   - **Environment:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`

4. **متغيرات البيئة:**
   - اضغط "Environment"
   - أضف المتغيرات:
     ```
     TELEGRAM_BOT_TOKEN=your_token
     GROQ_API_KEY=your_key
     NODE_ENV=production
     ```

5. **النشر:**
   - اضغط "Create Web Service"
   - انتظر اكتمال النشر

### 3️⃣ Heroku (مدفوع الآن)

#### المميزات:
- ✅ موثوقية عالية
- ✅ دعم متقدم
- ✅ تطبيقات قوية

#### خطوات النشر:

```bash
# 1. تثبيت Heroku CLI
curl https://cli-assets.heroku.com/install.sh | sh

# 2. تسجيل الدخول
heroku login

# 3. إنشاء تطبيق
heroku create your-app-name

# 4. إضافة متغيرات البيئة
heroku config:set TELEGRAM_BOT_TOKEN=your_token
heroku config:set GROQ_API_KEY=your_key
heroku config:set NODE_ENV=production

# 5. النشر
git push heroku main

# 6. عرض السجلات
heroku logs --tail
```

### 4️⃣ VPS عادي (DigitalOcean, Linode, AWS)

#### المميزات:
- ✅ تحكم كامل
- ✅ أداء عالي
- ✅ سعر معقول

#### خطوات النشر:

1. **الاتصال بالخادم:**
   ```bash
   ssh root@your_server_ip
   ```

2. **تثبيت Node.js:**
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

3. **استنساخ المشروع:**
   ```bash
   cd /home
   git clone https://github.com/your-username/telegram-bot-ai.git
   cd telegram-bot-ai
   ```

4. **تثبيت المكتبات:**
   ```bash
   npm install --production
   ```

5. **إعداد المتغيرات:**
   ```bash
   cp .env.example .env
   nano .env  # عدّل البيانات
   ```

6. **تثبيت PM2 (لإدارة العملية):**
   ```bash
   sudo npm install -g pm2
   pm2 start src/index.js --name "telegram-bot"
   pm2 save
   pm2 startup
   ```

7. **إعادة التشغيل التلقائي:**
   ```bash
   pm2 restart all
   pm2 logs telegram-bot
   ```

### 5️⃣ Docker على VPS

#### خطوات النشر:

1. **تثبيت Docker:**
   ```bash
   curl -fsSL https://get.docker.com -o get-docker.sh
   sudo sh get-docker.sh
   ```

2. **بناء الصورة:**
   ```bash
   docker build -t telegram-bot-ai .
   ```

3. **تشغيل الحاوية:**
   ```bash
   docker run -d \
     --name telegram-bot \
     -e TELEGRAM_BOT_TOKEN=your_token \
     -e GROQ_API_KEY=your_key \
     -v $(pwd)/data:/app/data \
     --restart unless-stopped \
     telegram-bot-ai
   ```

4. **المراقبة:**
   ```bash
   docker logs -f telegram-bot
   ```

## 📊 مقارنة الخيارات

| الخيار | السعر | السهولة | الأداء | الموثوقية |
|--------|-------|--------|--------|-----------|
| Railway | مجاني/مدفوع | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ |
| Render | مجاني/مدفوع | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ |
| Heroku | مدفوع | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| VPS | مدفوع | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| Docker | مدفوع | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |

## 🔧 المراقبة والصيانة

### عرض السجلات:
```bash
# Railway
railway logs

# Render
render logs

# Heroku
heroku logs --tail

# PM2
pm2 logs telegram-bot

# Docker
docker logs -f telegram-bot
```

### إعادة التشغيل:
```bash
# Railway
railway restart

# Render
render restart

# Heroku
heroku restart

# PM2
pm2 restart telegram-bot

# Docker
docker restart telegram-bot
```

### التحديثات:
```bash
# سحب التحديثات الجديدة
git pull origin main

# إعادة النشر (يختلف حسب المنصة)
git push heroku main  # Heroku
git push origin main  # Railway/Render (تلقائي)
```

## 🛡️ نصائح الأمان

1. **حماية المتغيرات:**
   - لا تحفظ المتغيرات في الكود
   - استخدم متغيرات البيئة فقط
   - لا تشارك مفاتيح API

2. **النسخ الاحتياطية:**
   ```bash
   # نسخ احتياطية من قاعدة البيانات
   cp data/bot.db data/bot.db.backup
   ```

3. **التحديثات:**
   - حدّث المكتبات بانتظام
   - تفقد الثغرات الأمنية

4. **المراقبة:**
   - راقب استخدام الموارد
   - تحقق من السجلات بانتظام

## 🐛 استكشاف المشاكل

### البوت لا يستجيب:
```bash
# تحقق من الحالة
pm2 status

# أعد التشغيل
pm2 restart telegram-bot

# تحقق من السجلات
pm2 logs telegram-bot
```

### خطأ في قاعدة البيانات:
```bash
# احذف قاعدة البيانات القديمة
rm data/bot.db

# أعد تشغيل البوت
pm2 restart telegram-bot
```

### مشاكل الذاكرة:
```bash
# تحقق من استخدام الموارد
pm2 monit

# أعد التشغيل
pm2 restart telegram-bot
```

## 📞 الدعم

للمساعدة:
- 📧 البريد: support@example.com
- 💬 التيليجرام: [@support_bot](https://t.me/support_bot)
- 🌐 الموقع: https://example.com

---

**آخر تحديث:** مايو 2026

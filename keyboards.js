import { Markup } from 'telegraf';

export const mainKeyboard = Markup.inlineKeyboard([
  [
    Markup.button.callback('💬 دردشة جديدة', 'new_chat'),
    Markup.button.callback('📋 محادثاتي', 'list_conversations'),
  ],
  [
    Markup.button.callback('⚙️ الإعدادات', 'settings'),
    Markup.button.callback('ℹ️ المساعدة', 'help'),
  ],
]);

export const modeKeyboard = Markup.inlineKeyboard([
  [
    Markup.button.callback('💬 دردشة عادية', 'mode_chat'),
    Markup.button.callback('💻 البرمجة', 'mode_code'),
  ],
  [
    Markup.button.callback('✨ إبداعي', 'mode_creative'),
    Markup.button.callback('⬅️ رجوع', 'back_main'),
  ],
]);

export const chatActionKeyboard = Markup.inlineKeyboard([
  [
    Markup.button.callback('🔄 محادثة جديدة', 'new_chat'),
    Markup.button.callback('🗑️ حذف المحادثة', 'delete_chat'),
  ],
  [
    Markup.button.callback('🧹 مسح الرسائل', 'clear_messages'),
    Markup.button.callback('📋 السجل', 'list_conversations'),
  ],
  [
    Markup.button.callback('⚙️ الإعدادات', 'settings'),
    Markup.button.callback('📞 الدعم', 'support'),
  ],
]);

export const settingsKeyboard = Markup.inlineKeyboard([
  [
    Markup.button.callback('🌍 اللغة', 'settings_language'),
    Markup.button.callback('🔔 الإشعارات', 'settings_notifications'),
  ],
  [
    Markup.button.callback('🎨 المظهر', 'settings_theme'),
    Markup.button.callback('⬅️ رجوع', 'back_main'),
  ],
]);

export const confirmKeyboard = (yesCallback, noCallback) => 
  Markup.inlineKeyboard([
    [
      Markup.button.callback('✅ نعم', yesCallback),
      Markup.button.callback('❌ لا', noCallback),
    ],
  ]);

export const backKeyboard = (callback = 'back_main') =>
  Markup.inlineKeyboard([
    [Markup.button.callback('⬅️ رجوع', callback)],
  ]);

export const conversationListKeyboard = (conversations) => {
  if (!conversations || conversations.length === 0) {
    return Markup.inlineKeyboard([
      [Markup.button.callback('➕ محادثة جديدة', 'new_chat')],
      [Markup.button.callback('⬅️ رجوع', 'back_main')],
    ]);
  }

  const buttons = conversations.slice(0, 5).map((conv) =>
    [Markup.button.callback(
      `${conv.mode === 'code' ? '💻' : '💬'} ${conv.title.substring(0, 20)}`,
      `select_conv_${conv.id}`
    )]
  );

  buttons.push([
    Markup.button.callback('➕ جديدة', 'new_chat'),
    Markup.button.callback('⬅️ رجوع', 'back_main'),
  ]);

  return Markup.inlineKeyboard(buttons);
};

export const notificationKeyboard = (enabled) =>
  Markup.inlineKeyboard([
    [
      Markup.button.callback(
        enabled ? '🔔 تفعيل ✓' : '🔕 تعطيل',
        'toggle_notifications'
      ),
    ],
    [Markup.button.callback('⬅️ رجوع', 'back_settings')],
  ]);

export const themeKeyboard = (currentTheme) =>
  Markup.inlineKeyboard([
    [
      Markup.button.callback(
        currentTheme === 'dark' ? '🌙 داكن ✓' : '🌙 داكن',
        'theme_dark'
      ),
      Markup.button.callback(
        currentTheme === 'light' ? '☀️ فاتح ✓' : '☀️ فاتح',
        'theme_light'
      ),
    ],
    [Markup.button.callback('⬅️ رجوع', 'back_settings')],
  ]);

export const languageKeyboard = (currentLang) =>
  Markup.inlineKeyboard([
    [
      Markup.button.callback(
        currentLang === 'ar' ? '🇸🇦 العربية ✓' : '🇸🇦 العربية',
        'lang_ar'
      ),
      Markup.button.callback(
        currentLang === 'en' ? '🇺🇸 English ✓' : '🇺🇸 English',
        'lang_en'
      ),
    ],
    [Markup.button.callback('⬅️ رجوع', 'back_settings')],
  ]);

export const supportKeyboard = Markup.inlineKeyboard([
  [
    Markup.button.url('📧 البريد الإلكتروني', 'mailto:support@example.com'),
    Markup.button.url('🌐 الموقع', 'https://example.com'),
  ],
  [Markup.button.callback('⬅️ رجوع', 'back_main')],
]);

// Status messages with emojis
export const messages = {
  welcome: `👋 مرحباً بك في بوت الذكاء الاصطناعي!

🤖 أنا هنا لمساعدتك في:
• 💬 الدردشة والإجابة على أسئلتك
• 💻 كتابة وشرح الأكواد البرمجية
• ✨ الكتابة الإبداعية والقصص

🔒 خصوصيتك محمية - كل محادثة خاصة بك فقط

اختر من الخيارات أدناه للبدء:`,

  newChat: `✨ تم إنشاء محادثة جديدة!

اختر الوضع المناسب:
💬 دردشة عادية - للأسئلة والنقاش
💻 البرمجة - للمساعدة في الأكواس
✨ إبداعي - للكتابة الإبداعية

يمكنك البدء بكتابة رسالتك الآن!`,

  modeChanged: (mode) => `✅ تم تغيير الوضع إلى: ${mode}`,

  chatDeleted: `🗑️ تم حذف المحادثة بنجاح`,

  messagesCleared: `🧹 تم مسح جميع الرسائل من هذه المحادثة`,

  help: `📚 دليل الاستخدام:

🎯 الأوامر الأساسية:
/start - البدء من جديد
/help - عرض المساعدة
/settings - الإعدادات

💡 نصائح:
• استخدم أوضاع مختلفة حسب احتياجك
• يمكنك حفظ محادثات متعددة
• جميع بيانات محادثاتك محمية وخاصة

❓ إذا واجهت مشكلة، اضغط على "الدعم"`,

  settings: `⚙️ الإعدادات:

🌍 اللغة: العربية
🔔 الإشعارات: مفعّلة
🎨 المظهر: داكن

اختر الإعداد الذي تريد تغييره:`,

  support: `📞 الدعم والمساعدة:

إذا واجهت أي مشكلة أو لديك اقتراحات:

📧 تواصل معنا عبر البريد الإلكتروني
🌐 زر موقعنا الرسمي

نحن هنا لمساعدتك! 😊`,

  error: `❌ حدث خطأ. يرجى المحاولة لاحقاً.`,

  loading: `⏳ جاري معالجة رسالتك...`,
};

// Emoji reactions for messages
export const reactions = {
  success: '✅',
  error: '❌',
  loading: '⏳',
  thinking: '🤔',
  happy: '😊',
  warning: '⚠️',
};

import 'dotenv/config';
import { Telegraf, session } from 'telegraf';
import { initializeDatabase, closeDatabase } from './database.js';
import { generateResponse, MODES, getModeEmoji } from './groqAI.js';
import {
  mainKeyboard,
  modeKeyboard,
  chatActionKeyboard,
  settingsKeyboard,
  confirmKeyboard,
  backKeyboard,
  conversationListKeyboard,
  notificationKeyboard,
  themeKeyboard,
  languageKeyboard,
  supportKeyboard,
  messages,
  reactions,
} from './keyboards.js';
import {
  getOrCreateUser,
  createConversation,
  getUserConversations,
  getConversation,
  deleteConversation,
  clearConversationMessages,
  addMessage,
  getConversationMessages,
  getUserSettings,
  updateUserSettings,
} from './database.js';

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);

// Session middleware
bot.use(session());

// Initialize database on startup
let db;
bot.launch = async function() {
  db = await initializeDatabase();
  return Telegraf.prototype.launch.call(this);
};

// Start command
bot.command('start', async (ctx) => {
  try {
    const user = await getOrCreateUser(ctx.from.id, {
      username: ctx.from.username,
      first_name: ctx.from.first_name,
      last_name: ctx.from.last_name,
      language_code: ctx.from.language_code,
    });

    ctx.session = ctx.session || {};
    ctx.session.userId = user.user_id;
    ctx.session.currentConversation = null;

    await ctx.reply(messages.welcome, mainKeyboard);
  } catch (error) {
    console.error('Start command error:', error);
    await ctx.reply(messages.error);
  }
});

// Help command
bot.command('help', async (ctx) => {
  try {
    await ctx.reply(messages.help, backKeyboard());
  } catch (error) {
    console.error('Help command error:', error);
    await ctx.reply(messages.error);
  }
});

// Settings command
bot.command('settings', async (ctx) => {
  try {
    const settings = await getUserSettings(ctx.from.id);
    await ctx.reply(messages.settings, settingsKeyboard);
  } catch (error) {
    console.error('Settings command error:', error);
    await ctx.reply(messages.error);
  }
});

// Callback queries
bot.action('new_chat', async (ctx) => {
  try {
    ctx.session = ctx.session || {};
    ctx.session.userId = ctx.from.id;

    const conversation = await createConversation(ctx.from.id);
    ctx.session.currentConversation = conversation.id;
    ctx.session.currentMode = 'chat';

    await ctx.editMessageText(messages.newChat, modeKeyboard);
  } catch (error) {
    console.error('New chat error:', error);
    await ctx.answerCbQuery('حدث خطأ', true);
  }
});

bot.action(/^mode_(.+)$/, async (ctx) => {
  try {
    const mode = ctx.match[1];
    ctx.session = ctx.session || {};
    ctx.session.currentMode = mode;

    const modeLabel = MODES[mode] || 'دردشة عادية';
    await ctx.editMessageText(
      `✅ ${messages.modeChanged(modeLabel)}\n\nيمكنك الآن كتابة رسالتك:`,
      chatActionKeyboard
    );
    await ctx.answerCbQuery(`تم التبديل إلى ${modeLabel}`);
  } catch (error) {
    console.error('Mode change error:', error);
    await ctx.answerCbQuery('حدث خطأ', true);
  }
});

bot.action('list_conversations', async (ctx) => {
  try {
    const conversations = await getUserConversations(ctx.from.id);
    await ctx.editMessageText(
      '📋 محادثاتك السابقة:',
      conversationListKeyboard(conversations)
    );
  } catch (error) {
    console.error('List conversations error:', error);
    await ctx.answerCbQuery('حدث خطأ', true);
  }
});

bot.action(/^select_conv_(\d+)$/, async (ctx) => {
  try {
    const conversationId = parseInt(ctx.match[1]);
    const conversation = await getConversation(conversationId);

    if (!conversation) {
      await ctx.answerCbQuery('المحادثة غير موجودة', true);
      return;
    }

    ctx.session = ctx.session || {};
    ctx.session.currentConversation = conversationId;
    ctx.session.currentMode = conversation.mode;

    const messages_list = await getConversationMessages(conversationId, 5);
    let text = `${getModeEmoji(conversation.mode)} ${conversation.title}\n\n`;
    text += `📝 عدد الرسائل: ${messages_list.length}\n`;
    text += `📅 تاريخ الإنشاء: ${new Date(conversation.created_at).toLocaleDateString('ar-SA')}\n\n`;
    text += 'اختر الإجراء:';

    await ctx.editMessageText(text, chatActionKeyboard);
  } catch (error) {
    console.error('Select conversation error:', error);
    await ctx.answerCbQuery('حدث خطأ', true);
  }
});

bot.action('delete_chat', async (ctx) => {
  try {
    ctx.session = ctx.session || {};
    if (!ctx.session.currentConversation) {
      await ctx.answerCbQuery('لا توجد محادثة مفتوحة', true);
      return;
    }

    await ctx.editMessageText(
      '⚠️ هل أنت متأكد من حذف هذه المحادثة؟',
      confirmKeyboard('confirm_delete', 'cancel_delete')
    );
  } catch (error) {
    console.error('Delete chat error:', error);
    await ctx.answerCbQuery('حدث خطأ', true);
  }
});

bot.action('confirm_delete', async (ctx) => {
  try {
    ctx.session = ctx.session || {};
    if (ctx.session.currentConversation) {
      await deleteConversation(ctx.session.currentConversation);
      ctx.session.currentConversation = null;

      await ctx.editMessageText(
        `${messages.chatDeleted}\n\nاختر من الخيارات:`,
        mainKeyboard
      );
      await ctx.answerCbQuery('تم حذف المحادثة');
    }
  } catch (error) {
    console.error('Confirm delete error:', error);
    await ctx.answerCbQuery('حدث خطأ', true);
  }
});

bot.action('clear_messages', async (ctx) => {
  try {
    ctx.session = ctx.session || {};
    if (!ctx.session.currentConversation) {
      await ctx.answerCbQuery('لا توجد محادثة مفتوحة', true);
      return;
    }

    await ctx.editMessageText(
      '⚠️ هل تريد مسح جميع الرسائل من هذه المحادثة؟',
      confirmKeyboard('confirm_clear', 'cancel_clear')
    );
  } catch (error) {
    console.error('Clear messages error:', error);
    await ctx.answerCbQuery('حدث خطأ', true);
  }
});

bot.action('confirm_clear', async (ctx) => {
  try {
    ctx.session = ctx.session || {};
    if (ctx.session.currentConversation) {
      await clearConversationMessages(ctx.session.currentConversation);

      await ctx.editMessageText(
        `${messages.messagesCleared}\n\nاختر من الخيارات:`,
        chatActionKeyboard
      );
      await ctx.answerCbQuery('تم مسح الرسائل');
    }
  } catch (error) {
    console.error('Confirm clear error:', error);
    await ctx.answerCbQuery('حدث خطأ', true);
  }
});

bot.action('settings', async (ctx) => {
  try {
    const settings = await getUserSettings(ctx.from.id);
    await ctx.editMessageText(messages.settings, settingsKeyboard);
  } catch (error) {
    console.error('Settings error:', error);
    await ctx.answerCbQuery('حدث خطأ', true);
  }
});

bot.action('settings_language', async (ctx) => {
  try {
    const settings = await getUserSettings(ctx.from.id);
    await ctx.editMessageText(
      '🌍 اختر اللغة:',
      languageKeyboard(settings.language)
    );
  } catch (error) {
    console.error('Language settings error:', error);
    await ctx.answerCbQuery('حدث خطأ', true);
  }
});

bot.action('settings_notifications', async (ctx) => {
  try {
    const settings = await getUserSettings(ctx.from.id);
    await ctx.editMessageText(
      '🔔 الإشعارات:',
      notificationKeyboard(settings.notifications_enabled)
    );
  } catch (error) {
    console.error('Notifications settings error:', error);
    await ctx.answerCbQuery('حدث خطأ', true);
  }
});

bot.action('settings_theme', async (ctx) => {
  try {
    const settings = await getUserSettings(ctx.from.id);
    await ctx.editMessageText(
      '🎨 اختر المظهر:',
      themeKeyboard(settings.theme)
    );
  } catch (error) {
    console.error('Theme settings error:', error);
    await ctx.answerCbQuery('حدث خطأ', true);
  }
});

bot.action('toggle_notifications', async (ctx) => {
  try {
    const settings = await getUserSettings(ctx.from.id);
    const newValue = settings.notifications_enabled ? 0 : 1;
    await updateUserSettings(ctx.from.id, { notifications_enabled: newValue });

    await ctx.editMessageText(
      '🔔 الإشعارات:',
      notificationKeyboard(newValue)
    );
    await ctx.answerCbQuery('تم تحديث الإشعارات');
  } catch (error) {
    console.error('Toggle notifications error:', error);
    await ctx.answerCbQuery('حدث خطأ', true);
  }
});

bot.action(/^theme_(.+)$/, async (ctx) => {
  try {
    const theme = ctx.match[1];
    const settings = await getUserSettings(ctx.from.id);
    await updateUserSettings(ctx.from.id, { theme });

    await ctx.editMessageText(
      '🎨 اختر المظهر:',
      themeKeyboard(theme)
    );
    await ctx.answerCbQuery(`تم تغيير المظهر إلى ${theme}`);
  } catch (error) {
    console.error('Theme change error:', error);
    await ctx.answerCbQuery('حدث خطأ', true);
  }
});

bot.action(/^lang_(.+)$/, async (ctx) => {
  try {
    const lang = ctx.match[1];
    const settings = await getUserSettings(ctx.from.id);
    await updateUserSettings(ctx.from.id, { language: lang });

    await ctx.editMessageText(
      '🌍 اختر اللغة:',
      languageKeyboard(lang)
    );
    await ctx.answerCbQuery(`تم تغيير اللغة`);
  } catch (error) {
    console.error('Language change error:', error);
    await ctx.answerCbQuery('حدث خطأ', true);
  }
});

bot.action('support', async (ctx) => {
  try {
    await ctx.editMessageText(messages.support, supportKeyboard);
  } catch (error) {
    console.error('Support error:', error);
    await ctx.answerCbQuery('حدث خطأ', true);
  }
});

bot.action(/^back_(.+)$/, async (ctx) => {
  try {
    const from = ctx.match[1];
    if (from === 'main') {
      await ctx.editMessageText(messages.welcome, mainKeyboard);
    } else if (from === 'settings') {
      const settings = await getUserSettings(ctx.from.id);
      await ctx.editMessageText(messages.settings, settingsKeyboard);
    }
  } catch (error) {
    console.error('Back action error:', error);
    await ctx.answerCbQuery('حدث خطأ', true);
  }
});

bot.action('cancel_delete', async (ctx) => {
  try {
    await ctx.editMessageText('تم الإلغاء', chatActionKeyboard);
  } catch (error) {
    console.error('Cancel delete error:', error);
    await ctx.answerCbQuery('حدث خطأ', true);
  }
});

bot.action('cancel_clear', async (ctx) => {
  try {
    await ctx.editMessageText('تم الإلغاء', chatActionKeyboard);
  } catch (error) {
    console.error('Cancel clear error:', error);
    await ctx.answerCbQuery('حدث خطأ', true);
  }
});

// Handle text messages
bot.on('text', async (ctx) => {
  try {
    ctx.session = ctx.session || {};
    ctx.session.userId = ctx.from.id;

    // Create user if not exists
    await getOrCreateUser(ctx.from.id, {
      username: ctx.from.username,
      first_name: ctx.from.first_name,
      last_name: ctx.from.last_name,
      language_code: ctx.from.language_code,
    });

    // Create conversation if not exists
    if (!ctx.session.currentConversation) {
      const conversation = await createConversation(ctx.from.id);
      ctx.session.currentConversation = conversation.id;
      ctx.session.currentMode = 'chat';
    }

    const conversationId = ctx.session.currentConversation;
    const mode = ctx.session.currentMode || 'chat';
    const userMessage = ctx.message.text;

    // Show loading message
    const loadingMsg = await ctx.reply(messages.loading);

    // Save user message
    await addMessage(conversationId, ctx.from.id, 'user', userMessage);

    // Generate response
    const response = await generateResponse(conversationId, userMessage, mode);

    // Save assistant message
    await addMessage(conversationId, ctx.from.id, 'assistant', response);

    // Delete loading message
    try {
      await ctx.deleteMessage(loadingMsg.message_id);
    } catch (e) {
      // Ignore delete errors
    }

    // Send response with action keyboard
    await ctx.reply(response, chatActionKeyboard);
  } catch (error) {
    console.error('Text message error:', error);
    await ctx.reply(messages.error);
  }
});

// Error handling
bot.catch((err, ctx) => {
  console.error('Bot error:', err);
  ctx.reply('❌ حدث خطأ غير متوقع. يرجى المحاولة لاحقاً.').catch(console.error);
});

// Graceful shutdown
process.once('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  await bot.stop('SIGINT');
  await closeDatabase();
  process.exit(0);
});

process.once('SIGTERM', async () => {
  console.log('Shutting down gracefully...');
  await bot.stop('SIGTERM');
  await closeDatabase();
  process.exit(0);
});

// Launch bot
console.log('🤖 Starting Telegram Bot...');
bot.launch().then(() => {
  console.log('✅ Bot started successfully!');
  console.log('📡 Listening for messages...');
}).catch((error) => {
  console.error('Failed to start bot:', error);
  process.exit(1);
});

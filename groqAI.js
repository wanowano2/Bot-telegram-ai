import Groq from 'groq-sdk';
import { getConversationMessages } from './database.js';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const MODEL = 'mixtral-8x7b-32768';

const SYSTEM_PROMPTS = {
  chat: `أنت مساعد ذكي ودود يتحدث باللغة العربية. 
تساعد المستخدمين بإجابات واضحة ومفيدة.
كن مختصراً وودياً في ردودك.`,
  
  code: `أنت مساعد برمجي متخصص يتحدث باللغة العربية.
تساعد المستخدمين في كتابة وشرح الأكواد البرمجية.
قدم أمثلة عملية وشرح واضح.
استخدم تنسيق الكود المناسب.`,
  
  creative: `أنت كاتب إبداعي يتحدث باللغة العربية.
تساعد المستخدمين في الكتابة الإبداعية والقصص.
كن خيالياً وملهماً في ردودك.`,
};

export async function generateResponse(conversationId, userMessage, mode = 'chat') {
  try {
    // Get conversation history
    const messages = await getConversationMessages(conversationId, 10);
    
    // Build messages array for Groq
    const groqMessages = [
      {
        role: 'system',
        content: SYSTEM_PROMPTS[mode] || SYSTEM_PROMPTS.chat,
      },
    ];

    // Add previous messages
    for (const msg of messages) {
      groqMessages.push({
        role: msg.role,
        content: msg.content,
      });
    }

    // Add current user message
    groqMessages.push({
      role: 'user',
      content: userMessage,
    });

    // Call Groq API
    const response = await groq.chat.completions.create({
      model: MODEL,
      messages: groqMessages,
      temperature: 0.7,
      max_tokens: 1024,
      top_p: 1,
      stop: null,
    });

    return response.choices[0]?.message?.content || 'عذراً، حدث خطأ في معالجة الرسالة.';
  } catch (error) {
    console.error('Groq API error:', error);
    
    if (error.message?.includes('rate_limit')) {
      return '⚠️ تم تجاوز حد الطلبات. يرجى المحاولة لاحقاً.';
    }
    
    if (error.message?.includes('authentication')) {
      return '❌ خطأ في المصادقة. يرجى التحقق من مفتاح API.';
    }
    
    return '❌ حدث خطأ في الاتصال بـ Groq AI. يرجى المحاولة لاحقاً.';
  }
}

export const MODES = {
  chat: '💬 دردشة عادية',
  code: '💻 وضع البرمجة',
  creative: '✨ الكتابة الإبداعية',
};

export function getModeEmoji(mode) {
  const emojis = {
    chat: '💬',
    code: '💻',
    creative: '✨',
  };
  return emojis[mode] || '💬';
}

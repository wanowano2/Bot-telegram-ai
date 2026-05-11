import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import {
  getUserConversations,
  getConversationWithMessages,
  createConversation,
  addMessage,
  getConversationMessages,
  deleteConversation,
  clearConversationMessages,
} from "./db";
import { invokeLLM } from "./_core/llm";

const conversationRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    return getUserConversations(ctx.user.id);
  }),

  get: protectedProcedure
    .input(z.object({ conversationId: z.number() }))
    .query(async ({ ctx, input }) => {
      const conv = await getConversationWithMessages(input.conversationId, ctx.user.id);
      if (!conv) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }
      return conv;
    }),

  create: protectedProcedure
    .input(z.object({ title: z.string().optional(), mode: z.enum(["chat", "code"]).optional() }))
    .mutation(async ({ ctx, input }) => {
      return createConversation(ctx.user.id, input.title || "New Chat", input.mode || "chat");
    }),

  delete: protectedProcedure
    .input(z.object({ conversationId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await deleteConversation(input.conversationId, ctx.user.id);
      return { success: true };
    }),

  clear: protectedProcedure
    .input(z.object({ conversationId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await clearConversationMessages(input.conversationId, ctx.user.id);
      return { success: true };
    }),
});

const messageRouter = router({
  send: protectedProcedure
    .input(z.object({ conversationId: z.number(), content: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Verify conversation ownership
      const conv = await getConversationWithMessages(input.conversationId, ctx.user.id);
      if (!conv) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      // Save user message
      await addMessage(input.conversationId, "user", input.content);

      // Get conversation history
      const messages = await getConversationMessages(input.conversationId);

      // Prepare messages for LLM
      const llmMessages = messages.map((msg) => ({
        role: msg.role as "user" | "assistant" | "system",
        content: msg.content as string,
      }));

      // Add system prompt
      const systemPrompt =
        conv.mode === "code"
          ? "أنت مساعد برمجة ذكي، تجيب على أسئلة البرمجة بالعربية مع أمثلة كود واضحة."
          : "أنت ChatGPT مساعد ذكي، تجيب بالعربية بشكل واضح ومفيد.";

      // Get AI response
      const response = await invokeLLM({
        messages: [
          { role: "system", content: systemPrompt },
          ...llmMessages.map(msg => ({
            role: msg.role,
            content: msg.content,
          })),
        ],
      });

      const assistantMessage = (typeof response.choices[0]?.message?.content === 'string' 
        ? response.choices[0]?.message?.content 
        : "عذراً، حدث خطأ في الحصول على الرد.") || "عذراً، حدث خطأ في الحصول على الرد.";

      // Save assistant message
      await addMessage(input.conversationId, "assistant", assistantMessage);

      return {
        userMessage: input.content,
        assistantMessage,
      };
    }),
});

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  conversation: conversationRouter,
  message: messageRouter,
});

export type AppRouter = typeof appRouter;

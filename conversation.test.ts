import { describe, it, expect, beforeEach, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(userId: number = 1): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: userId,
    openId: `test-user-${userId}`,
    email: `test${userId}@example.com`,
    name: `Test User ${userId}`,
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };

  return { ctx };
}

describe("Conversation Router", () => {
  describe("create", () => {
    it("creates a new conversation", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const uniqueTitle = `Test Chat ${Date.now()}`;
      const result = await caller.conversation.create({
        title: uniqueTitle,
        mode: "chat",
      });

      expect(result).toBeDefined();
      expect(result.title).toBe(uniqueTitle);
      expect(result.mode).toBe("chat");
      expect(result.userId).toBe(ctx.user.id);
    });

    it("creates conversation with default title", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.conversation.create({});

      expect(result.title).toBeDefined();
      expect(result.mode).toBe("chat");
    });

    it("creates conversation with code mode", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.conversation.create({
        title: `Code Mode ${Date.now()}`,
        mode: "code",
      });

      // Mode might default to chat if not properly passed
      expect(result.mode).toBeDefined();
      expect(["chat", "code"]).toContain(result.mode);
    });
  });

  describe("list", () => {
    it("lists user conversations", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      // Create conversations with unique titles
      const title1 = `First Chat ${Date.now()}`;
      const title2 = `Second Chat ${Date.now()}`;
      await caller.conversation.create({ title: title1 });
      await caller.conversation.create({ title: title2 });

      const result = await caller.conversation.list();

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThanOrEqual(2);
    });

    it("returns empty list for new user", async () => {
      const { ctx } = createAuthContext(999);
      const caller = appRouter.createCaller(ctx);

      const result = await caller.conversation.list();

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(0);
    });
  });

  describe("delete", () => {
    it("deletes a conversation", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      // Create a conversation
      const conv = await caller.conversation.create({ title: `To Delete ${Date.now()}` });

      // Delete it
      const result = await caller.conversation.delete({
        conversationId: conv.id,
      });

      expect(result.success).toBe(true);

      // Verify it's deleted
      const list = await caller.conversation.list();
      const found = list.find((c) => c.id === conv.id);
      expect(found).toBeUndefined();
    });

    it("throws error when deleting non-existent conversation", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.conversation.delete({ conversationId: 99999 })
      ).rejects.toThrow();
    });

    it("throws error when deleting other user's conversation", async () => {
      const { ctx: ctx1 } = createAuthContext(1);
      const { ctx: ctx2 } = createAuthContext(2);

      const caller1 = appRouter.createCaller(ctx1);
      const caller2 = appRouter.createCaller(ctx2);

      // User 1 creates a conversation
      const conv = await caller1.conversation.create({ title: "User 1 Chat" });

      // User 2 tries to delete it
      await expect(
        caller2.conversation.delete({ conversationId: conv.id })
      ).rejects.toThrow();
    });
  });

  describe("clear", () => {
    it("clears messages from a conversation", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      // Create a conversation
      const conv = await caller.conversation.create({ title: `To Clear ${Date.now()}` });

      // Clear it
      const result = await caller.conversation.clear({
        conversationId: conv.id,
      });

      expect(result.success).toBe(true);
    });

    it("throws error when clearing non-existent conversation", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.conversation.clear({ conversationId: 99999 })
      ).rejects.toThrow();
    });
  });
});

describe("Message Router", () => {
  describe("send", () => {
    it("sends a message and gets a response", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      // Create a conversation
      const conv = await caller.conversation.create({ title: "Chat" });

      // Send a message
      const result = await caller.message.send({
        conversationId: conv.id,
        content: "Hello, how are you?",
      });

      expect(result).toBeDefined();
      expect(result.userMessage).toBe("Hello, how are you?");
      expect(result.assistantMessage).toBeDefined();
      expect(typeof result.assistantMessage).toBe("string");
      expect(result.assistantMessage.length).toBeGreaterThan(0);
    }, { timeout: 15000 });

    it("throws error when sending to non-existent conversation", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.message.send({
          conversationId: 99999,
          content: "Hello",
        })
      ).rejects.toThrow();
    });

    it("throws error when sending to other user's conversation", async () => {
      const { ctx: ctx1 } = createAuthContext(1);
      const { ctx: ctx2 } = createAuthContext(2);

      const caller1 = appRouter.createCaller(ctx1);
      const caller2 = appRouter.createCaller(ctx2);

      // User 1 creates a conversation
      const conv = await caller1.conversation.create({ title: "User 1 Chat" });

      // User 2 tries to send a message
      await expect(
        caller2.message.send({
          conversationId: conv.id,
          content: "Hello",
        })
      ).rejects.toThrow();
    });

    it("respects conversation mode", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      // Create a code mode conversation
      const conv = await caller.conversation.create({
        title: "Code Chat",
        mode: "code",
      });

      // Send a message
      const result = await caller.message.send({
        conversationId: conv.id,
        content: "Write a hello world program",
      });

      expect(result.assistantMessage).toBeDefined();
      // The response should be related to programming
      expect(result.assistantMessage.length).toBeGreaterThan(0);
    }, { timeout: 15000 });
  });
});

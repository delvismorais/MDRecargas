import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { getDb } from "./db";
import { blogPosts, blogComments, blogCommentReplies } from "../drizzle/schema";
import { eq } from "drizzle-orm";

// Estes testes escrevem no banco. Sem DATABASE_URL, o ambiente não tem a dependência necessária.
describe.skipIf(!process.env.DATABASE_URL)("Blog Routers", () => {
  let db: any;
  let testPostId: number;

  beforeAll(async () => {
    db = await getDb();
    if (!db) {
      throw new Error("Database not available");
    }

    // Create a test post
    const result = await db.insert(blogPosts).values({
      title: "Test Post",
      slug: "test-post",
      content: "This is a test post",
      excerpt: "Test excerpt",
      author: "Test Author",
      isPublished: 1,
      viewCount: 0,
      likeCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Get the inserted post ID
    const posts = await db.select().from(blogPosts).where(eq(blogPosts.slug, "test-post")).limit(1);
    if (posts.length > 0) {
      testPostId = posts[0].id;
    }
  });

  afterAll(async () => {
    if (db && testPostId) {
      // Clean up test data
      await db.delete(blogComments).where(eq(blogComments.postId, testPostId));
      await db.delete(blogPosts).where(eq(blogPosts.id, testPostId));
    }
  });

  describe("Comments", () => {
    it("should create a comment", async () => {
      if (!testPostId) {
        throw new Error("Test post not created");
      }

      const result = await db.insert(blogComments).values({
        postId: testPostId,
        authorName: "Test User",
        authorEmail: "test@example.com",
        content: "This is a test comment",
        isApproved: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const comments = await db.select().from(blogComments).where(eq(blogComments.postId, testPostId));
      expect(comments.length).toBeGreaterThan(0);
      expect(comments[0].authorName).toBe("Test User");
      expect(comments[0].isApproved).toBe(0);
    });

    it("should approve a comment", async () => {
      if (!testPostId) {
        throw new Error("Test post not created");
      }

      // Create a comment
      await db.insert(blogComments).values({
        postId: testPostId,
        authorName: "Test User 2",
        authorEmail: "test2@example.com",
        content: "This is another test comment",
        isApproved: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Get the comment
      const comments = await db.select().from(blogComments).where(eq(blogComments.postId, testPostId));
      const testComment = comments.find(c => c.authorName === "Test User 2");

      if (testComment) {
        // Approve the comment
        await db.update(blogComments).set({ isApproved: 1 }).where(eq(blogComments.id, testComment.id));

        // Verify it's approved
        const updatedComments = await db.select().from(blogComments).where(eq(blogComments.id, testComment.id));
        expect(updatedComments[0].isApproved).toBe(1);
      }
    });

    it("should delete a comment", async () => {
      if (!testPostId) {
        throw new Error("Test post not created");
      }

      // Create a comment
      await db.insert(blogComments).values({
        postId: testPostId,
        authorName: "Test User 3",
        authorEmail: "test3@example.com",
        content: "This comment will be deleted",
        isApproved: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Get the comment
      const comments = await db.select().from(blogComments).where(eq(blogComments.postId, testPostId));
      const testComment = comments.find(c => c.authorName === "Test User 3");

      if (testComment) {
        // Delete the comment
        await db.delete(blogComments).where(eq(blogComments.id, testComment.id));

        // Verify it's deleted
        const deletedComments = await db.select().from(blogComments).where(eq(blogComments.id, testComment.id));
        expect(deletedComments.length).toBe(0);
      }
    });
  });

  describe("Post Statistics", () => {
    it("should increment views", async () => {
      if (!testPostId) {
        throw new Error("Test post not created");
      }

      const initialPost = await db.select().from(blogPosts).where(eq(blogPosts.id, testPostId)).limit(1);
      const initialViews = initialPost[0].viewCount;

      // Increment views
      await db.update(blogPosts).set({ viewCount: initialViews + 1 }).where(eq(blogPosts.id, testPostId));

      // Verify views were incremented
      const updatedPost = await db.select().from(blogPosts).where(eq(blogPosts.id, testPostId)).limit(1);
      expect(updatedPost[0].viewCount).toBe(initialViews + 1);
    });

    it("should increment likes", async () => {
      if (!testPostId) {
        throw new Error("Test post not created");
      }

      const initialPost = await db.select().from(blogPosts).where(eq(blogPosts.id, testPostId)).limit(1);
      const initialLikes = initialPost[0].likeCount || 0;

      // Increment likes
      await db.update(blogPosts).set({ likeCount: initialLikes + 1 }).where(eq(blogPosts.id, testPostId));

      // Verify likes were incremented
      const updatedPost = await db.select().from(blogPosts).where(eq(blogPosts.id, testPostId)).limit(1);
      expect(updatedPost[0].likeCount).toBe(initialLikes + 1);
    });

    it("should set views to a specific value", async () => {
      if (!testPostId) {
        throw new Error("Test post not created");
      }

      const newViewCount = 100;

      // Set views
      await db.update(blogPosts).set({ viewCount: newViewCount }).where(eq(blogPosts.id, testPostId));

      // Verify views were set
      const updatedPost = await db.select().from(blogPosts).where(eq(blogPosts.id, testPostId)).limit(1);
      expect(updatedPost[0].viewCount).toBe(newViewCount);
    });

    it("should set likes to a specific value", async () => {
      if (!testPostId) {
        throw new Error("Test post not created");
      }

      const newLikeCount = 50;

      // Set likes
      await db.update(blogPosts).set({ likeCount: newLikeCount }).where(eq(blogPosts.id, testPostId));

      // Verify likes were set
      const updatedPost = await db.select().from(blogPosts).where(eq(blogPosts.id, testPostId)).limit(1);
      expect(updatedPost[0].likeCount).toBe(newLikeCount);
    });
  });

  describe("Comment Replies", () => {
    let testCommentId: number;

    beforeAll(async () => {
      if (!testPostId) {
        throw new Error("Test post not created");
      }

      // Create a test comment
      const result = await db.insert(blogComments).values({
        postId: testPostId,
        authorName: "Test Commenter",
        authorEmail: "commenter@example.com",
        content: "This is a test comment for replies",
        isApproved: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Get the inserted comment ID
      const comments = await db.select().from(blogComments).where(eq(blogComments.authorName, "Test Commenter")).limit(1);
      if (comments.length > 0) {
        testCommentId = comments[0].id;
      }
    });

    afterAll(async () => {
      if (db && testCommentId) {
        // Clean up test replies
        await db.delete(blogCommentReplies).where(eq(blogCommentReplies.commentId, testCommentId));
      }
    });

    it("should create a reply to a comment", async () => {
      if (!testCommentId) {
        throw new Error("Test comment not created");
      }

      const result = await db.insert(blogCommentReplies).values({
        commentId: testCommentId,
        authorName: "Test Replier",
        authorEmail: "replier@example.com",
        content: "This is a test reply",
        isApproved: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const replies = await db.select().from(blogCommentReplies).where(eq(blogCommentReplies.commentId, testCommentId));
      expect(replies.length).toBeGreaterThan(0);
      expect(replies[0].authorName).toBe("Test Replier");
    });

    it("should get all replies for a comment", async () => {
      if (!testCommentId) {
        throw new Error("Test comment not created");
      }

      const replies = await db.select().from(blogCommentReplies).where(eq(blogCommentReplies.commentId, testCommentId));
      expect(replies.length).toBeGreaterThan(0);
    });

    it("should delete a reply", async () => {
      if (!testCommentId) {
        throw new Error("Test comment not created");
      }

      // Create a reply to delete
      await db.insert(blogCommentReplies).values({
        commentId: testCommentId,
        authorName: "Test Replier to Delete",
        authorEmail: "delete@example.com",
        content: "This reply will be deleted",
        isApproved: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Get the reply
      const replies = await db.select().from(blogCommentReplies).where(eq(blogCommentReplies.commentId, testCommentId));
      const testReply = replies.find(r => r.authorName === "Test Replier to Delete");

      if (testReply) {
        // Delete the reply
        await db.delete(blogCommentReplies).where(eq(blogCommentReplies.id, testReply.id));

        // Verify it's deleted
        const deletedReplies = await db.select().from(blogCommentReplies).where(eq(blogCommentReplies.id, testReply.id));
        expect(deletedReplies.length).toBe(0);
      }
    });
  });
});

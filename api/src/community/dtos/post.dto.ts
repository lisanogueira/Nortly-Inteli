import { z } from 'zod';

const authorSchema = z.object({
  id: z.string(),
  name: z.string(),
  isMentor: z.boolean(),
  isMe: z.boolean(),
  careerId: z.string().nullable(),
  avatarUrl: z.string().nullable(),
});

export const postSchema = z.object({
  id: z.string(),
  author: authorSchema,
  text: z.string(),
  tag: z.string(),
  sticker: z.string().nullable(),
  createdAt: z.string(),
  likes: z.number(),
  liked: z.boolean(),
  replyCount: z.number(),
});

export type Post = z.output<typeof postSchema>;

export const replySchema = z.object({
  id: z.string(),
  author: authorSchema,
  text: z.string(),
  createdAt: z.string(),
  likes: z.number(),
  liked: z.boolean(),
});

export type Reply = z.output<typeof replySchema>;

export const postListSchema = z.object({ posts: z.array(postSchema) });

export type PostList = z.output<typeof postListSchema>;

export const postDetailSchema = z.discriminatedUnion('visibility', [
  z.object({ visibility: z.literal('visible'), post: postSchema, replies: z.array(replySchema) }),
  z.object({ visibility: z.literal('removed'), replies: z.array(replySchema) }),
  z.object({ visibility: z.literal('hidden') }),
]);

export type PostDetail = z.output<typeof postDetailSchema>;

export const likeResultSchema = z.object({ liked: z.boolean(), likes: z.number() });

export type LikeResult = z.output<typeof likeResultSchema>;

export const postBodySchema = z.object({ text: z.string(), tag: z.string() });

export type PostBody = z.output<typeof postBodySchema>;

export const replyBodySchema = z.object({ text: z.string() });

export type ReplyBody = z.output<typeof replyBodySchema>;

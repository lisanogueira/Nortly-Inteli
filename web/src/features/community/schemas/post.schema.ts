import { stickerIdSchema } from '@/features/album';
import { z } from 'zod';
import type { LikeResult, Post, PostDetail, Reply } from '../interfaces/post.interface';

export const careerIdSchema = z.string().min(1);
export const postTagSchema = z.string().min(1);

const authorSchema = z.object({
  id: z.string(),
  name: z.string(),
  isMentor: z.boolean(),
  isMe: z.boolean(),
  careerId: careerIdSchema.nullable(),
  avatarUrl: z.string().nullable(),
});

export const postSchema = z.object({
  id: z.string(),
  author: authorSchema,
  text: z.string(),
  tag: postTagSchema,
  sticker: stickerIdSchema.nullable(),
  createdAt: z.string(),
  likes: z.number(),
  liked: z.boolean(),
  replyCount: z.number(),
}) satisfies z.ZodType<Post>;

export const replySchema = z.object({
  id: z.string(),
  author: authorSchema,
  text: z.string(),
  createdAt: z.string(),
  likes: z.number(),
  liked: z.boolean(),
}) satisfies z.ZodType<Reply>;

export const postListSchema = z.object({ posts: z.array(postSchema) });

export const postDetailSchema = z.discriminatedUnion('visibility', [
  z.object({ visibility: z.literal('visible'), post: postSchema, replies: z.array(replySchema) }),
  z.object({ visibility: z.literal('removed'), replies: z.array(replySchema) }),
  z.object({ visibility: z.literal('hidden') }),
]) satisfies z.ZodType<PostDetail>;

export const likeResultSchema = z.object({
  liked: z.boolean(),
  likes: z.number(),
}) satisfies z.ZodType<LikeResult>;

import { http } from '@/shared/lib/http';
import type { Mentor } from '../interfaces/mentor.interface';
import type { ReportInput } from '../interfaces/moderation.interface';
import type { PersonProfile } from '../interfaces/person.interface';
import type {
  LikeResult,
  NewPostInput,
  Post,
  PostDetail,
  Reply,
} from '../interfaces/post.interface';
import { mentorListSchema } from '../schemas/mentor.schema';
import { personProfileSchema } from '../schemas/person.schema';
import {
  likeResultSchema,
  postDetailSchema,
  postListSchema,
  postSchema,
  replySchema,
} from '../schemas/post.schema';

export const communityService = {
  async posts(): Promise<Post[]> {
    const { data } = await http.get<unknown>('/community/posts');
    return postListSchema.parse(data).posts;
  },
  async post(postId: string): Promise<PostDetail> {
    const { data } = await http.get<unknown>(`/community/posts/${postId}`);
    return postDetailSchema.parse(data);
  },
  async publish(input: NewPostInput): Promise<Post> {
    const { data } = await http.post<unknown>('/community/posts', input);
    return postSchema.parse(data);
  },
  async like(postId: string): Promise<LikeResult> {
    const { data } = await http.post<unknown>(`/community/posts/${postId}/like`);
    return likeResultSchema.parse(data);
  },
  async reply(postId: string, text: string): Promise<Reply> {
    const { data } = await http.post<unknown>(`/community/posts/${postId}/replies`, { text });
    return replySchema.parse(data);
  },
  async likeReply(postId: string, replyId: string): Promise<LikeResult> {
    const { data } = await http.post<unknown>(`/community/posts/${postId}/replies/${replyId}/like`);
    return likeResultSchema.parse(data);
  },
  async report(input: ReportInput): Promise<void> {
    await http.post('/community/reports', input);
  },
  async block(userId: string): Promise<void> {
    await http.post('/community/blocks', { userId });
  },
  async mentors(): Promise<Mentor[]> {
    const { data } = await http.get<unknown>('/community/mentors');
    return mentorListSchema.parse(data).mentors;
  },
  async person(personId: string): Promise<PersonProfile> {
    const { data } = await http.get<unknown>(`/community/people/${personId}`);
    return personProfileSchema.parse(data);
  },
};

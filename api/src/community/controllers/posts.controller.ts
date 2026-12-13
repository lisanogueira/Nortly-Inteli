import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Param, Post } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import { RateLimit } from '../../common/rate-limit.decorator';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { rateLimits } from '../../config/rate-limits';
import {
  postBodySchema,
  replyBodySchema,
  type LikeResult,
  type Post as PostView,
  type PostBody,
  type PostDetail,
  type PostList,
  type Reply,
  type ReplyBody,
} from '../dtos/post.dto';
import { GetPostUseCase } from '../use-cases/get-post.use-case';
import { LikePostUseCase } from '../use-cases/like-post.use-case';
import { LikeReplyUseCase } from '../use-cases/like-reply.use-case';
import { ListPostsUseCase } from '../use-cases/list-posts.use-case';
import { PublishPostUseCase } from '../use-cases/publish-post.use-case';
import { ReplyToPostUseCase } from '../use-cases/reply-to-post.use-case';

const failures = {
  post: { code: 'invalid_post', message: 'Invalid post' },
  reply: { code: 'invalid_reply', message: 'Invalid reply' },
};

@Controller('community/posts')
export class PostsController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(ListPostsUseCase) private readonly listPosts: ListPostsUseCase,
    @Inject(PublishPostUseCase) private readonly publishPost: PublishPostUseCase,
    @Inject(GetPostUseCase) private readonly getPost: GetPostUseCase,
    @Inject(LikePostUseCase) private readonly likePost: LikePostUseCase,
    @Inject(ReplyToPostUseCase) private readonly replyToPost: ReplyToPostUseCase,
    @Inject(LikeReplyUseCase) private readonly likeReply: LikeReplyUseCase,
  ) {}

  @Get()
  list(): Promise<PostList> {
    return this.listPosts.execute(getPrincipal(this.cls).userId);
  }

  @RateLimit(rateLimits.communityPost)
  @Post()
  publish(
    @Body(new ZodValidationPipe(postBodySchema, failures.post)) body: PostBody,
  ): Promise<PostView> {
    return this.publishPost.execute(getPrincipal(this.cls).userId, body);
  }

  @Get(':postId')
  detail(@Param('postId') postId: string): Promise<PostDetail> {
    return this.getPost.execute(getPrincipal(this.cls).userId, postId);
  }

  @RateLimit(rateLimits.communityLike)
  @Post(':postId/like')
  @HttpCode(HttpStatus.OK)
  like(@Param('postId') postId: string): Promise<LikeResult> {
    return this.likePost.execute(getPrincipal(this.cls).userId, postId);
  }

  @RateLimit(rateLimits.communityReply)
  @Post(':postId/replies')
  reply(
    @Param('postId') postId: string,
    @Body(new ZodValidationPipe(replyBodySchema, failures.reply)) body: ReplyBody,
  ): Promise<Reply> {
    return this.replyToPost.execute(getPrincipal(this.cls).userId, postId, body);
  }

  @RateLimit(rateLimits.communityLike)
  @Post(':postId/replies/:replyId/like')
  @HttpCode(HttpStatus.OK)
  likeAReply(
    @Param('postId') postId: string,
    @Param('replyId') replyId: string,
  ): Promise<LikeResult> {
    return this.likeReply.execute(getPrincipal(this.cls).userId, postId, replyId);
  }
}

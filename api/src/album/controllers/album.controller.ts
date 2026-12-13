import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Param, Post } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { shareBodySchema, type Album, type ShareBody, type ShareResult } from '../dtos/album.dto';
import { GetAlbumUseCase } from '../use-cases/get-album.use-case';
import { MarkStickerSeenUseCase } from '../use-cases/mark-sticker-seen.use-case';
import { ShareStickerUseCase } from '../use-cases/share-sticker.use-case';

const invalidPost = { code: 'invalid_post', message: 'Invalid post' };

@Controller('album')
export class AlbumController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(GetAlbumUseCase) private readonly getAlbum: GetAlbumUseCase,
    @Inject(MarkStickerSeenUseCase) private readonly markSeen: MarkStickerSeenUseCase,
    @Inject(ShareStickerUseCase) private readonly shareSticker: ShareStickerUseCase,
  ) {}

  @Get()
  album(): Promise<Album> {
    return this.getAlbum.execute(getPrincipal(this.cls).userId);
  }

  @Post('stickers/:stickerId/share')
  share(
    @Param('stickerId') stickerId: string,
    @Body(new ZodValidationPipe(shareBodySchema, invalidPost)) body: ShareBody,
  ): Promise<ShareResult> {
    return this.shareSticker.execute(getPrincipal(this.cls).userId, stickerId, body.text);
  }

  @Post('stickers/:stickerId/seen')
  @HttpCode(HttpStatus.OK)
  seen(@Param('stickerId') stickerId: string): Promise<Album> {
    return this.markSeen.execute(getPrincipal(this.cls).userId, stickerId);
  }
}

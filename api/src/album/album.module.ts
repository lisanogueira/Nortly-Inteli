import { Module } from '@nestjs/common';
import { AuthModule } from '../auth';
import { BillingModule } from '../billing';
import { CLOCK, systemClock } from '../common/clock';
import { CommunityModule } from '../community';
import { ProgressModule } from '../progress';
import { RoomsModule } from '../rooms';
import { SimuladoModule } from '../simulado';
import { TrailModule } from '../trail';
import { MeteredAiUsageFacts } from './ai-usage-facts';
import { AlbumBuilder } from './album-builder';
import { LiveCommunityFacts } from './community-facts';
import { AlbumController } from './controllers/album.controller';
import { AI_USAGE_FACTS_READER } from './interfaces/ai-usage-facts-reader';
import { COMMUNITY_FACTS_READER } from './interfaces/community-facts-reader';
import { STICKER_UNLOCK_REPOSITORY } from './interfaces/sticker-unlock.repository';
import { PrismaStickerUnlockRepository } from './repositories/prisma-sticker-unlock.repository';
import { GetAlbumUseCase } from './use-cases/get-album.use-case';
import { MarkStickerSeenUseCase } from './use-cases/mark-sticker-seen.use-case';
import { ShareStickerUseCase } from './use-cases/share-sticker.use-case';

@Module({
  imports: [
    AuthModule,
    TrailModule,
    ProgressModule,
    CommunityModule,
    RoomsModule,
    BillingModule,
    SimuladoModule,
  ],
  controllers: [AlbumController],
  providers: [
    { provide: STICKER_UNLOCK_REPOSITORY, useClass: PrismaStickerUnlockRepository },
    { provide: COMMUNITY_FACTS_READER, useClass: LiveCommunityFacts },
    { provide: AI_USAGE_FACTS_READER, useClass: MeteredAiUsageFacts },
    { provide: CLOCK, useValue: systemClock },
    AlbumBuilder,
    GetAlbumUseCase,
    MarkStickerSeenUseCase,
    ShareStickerUseCase,
  ],
  exports: [AlbumBuilder],
})
export class AlbumModule {}

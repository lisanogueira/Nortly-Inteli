import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  ContentRemovalRepository,
  RemovableTarget,
} from '../interfaces/content-removal.repository';

@Injectable()
export class PrismaContentRemovalRepository implements ContentRemovalRepository {
  async remove(tx: Tx, target: RemovableTarget, at: Date): Promise<boolean> {
    switch (target.type) {
      case 'post': {
        const { count } = await tx.post.updateMany({
          where: { id: target.id, removedAt: null },
          data: { removedAt: at },
        });
        return count > 0;
      }
      case 'reply': {
        const { count } = await tx.reply.updateMany({
          where: { id: target.id, removedAt: null },
          data: { removedAt: at },
        });
        return count > 0;
      }
      case 'room': {
        const room = await tx.studyRoom.findUnique({ where: { id: target.id } });
        if (!room || room.removedAt) return false;
        await tx.studyRoom.update({
          where: { id: target.id },
          data: { removedAt: at, cancelledAt: room.cancelledAt ?? at },
        });
        return true;
      }
    }
  }

  async restore(tx: Tx, target: RemovableTarget): Promise<boolean> {
    switch (target.type) {
      case 'post': {
        const { count } = await tx.post.updateMany({
          where: { id: target.id, removedAt: { not: null }, text: { not: '' } },
          data: { removedAt: null },
        });
        return count > 0;
      }
      case 'reply': {
        const { count } = await tx.reply.updateMany({
          where: { id: target.id, removedAt: { not: null } },
          data: { removedAt: null },
        });
        return count > 0;
      }
      case 'room': {
        const room = await tx.studyRoom.findUnique({ where: { id: target.id } });
        if (!room?.removedAt) return false;
        const cancelledByRemoval = room.cancelledAt?.getTime() === room.removedAt.getTime();
        await tx.studyRoom.update({
          where: { id: target.id },
          data: { removedAt: null, cancelledAt: cancelledByRemoval ? null : room.cancelledAt },
        });
        return true;
      }
    }
  }
}

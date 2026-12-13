import { Controller, Get, Inject } from '@nestjs/common';
import { Staff } from '../../common/staff.decorator';
import type { Reviews } from '../dtos/admin.dto';
import { ListReviewsUseCase } from '../use-cases/list-reviews.use-case';

@Controller('admin')
export class AdminController {
  constructor(@Inject(ListReviewsUseCase) private readonly listReviews: ListReviewsUseCase) {}

  @Get('reviews')
  @Staff('mentorship.decide')
  reviews(): Promise<Reviews> {
    return this.listReviews.execute();
  }
}

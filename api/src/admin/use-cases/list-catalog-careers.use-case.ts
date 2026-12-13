import { Inject, Injectable } from '@nestjs/common';
import { CATALOG_ADMIN_REPOSITORY, type CatalogAdminRepository } from '../../content';
import { DatabaseService } from '../../database/database.service';
import { careerAdminItemView } from '../domain/catalog-views';
import type { CareerAdminItem } from '../dtos/admin-catalog.dto';

@Injectable()
export class ListCatalogCareersUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CATALOG_ADMIN_REPOSITORY) private readonly catalog: CatalogAdminRepository,
  ) {}

  execute(): Promise<CareerAdminItem[]> {
    return this.database.transaction(async (tx) =>
      (await this.catalog.listCareers(tx)).map(careerAdminItemView),
    );
  }
}

import { Module } from '@nestjs/common';
import { OBJECT_STORAGE } from './interfaces/object-storage';
import { S3ObjectStorage } from './services/s3-object-storage';

@Module({
  providers: [{ provide: OBJECT_STORAGE, useClass: S3ObjectStorage }],
  exports: [OBJECT_STORAGE],
})
export class StorageModule {}

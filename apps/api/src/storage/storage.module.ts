import { Module } from '@nestjs/common';
import { LocalUploadsController } from './local-uploads.controller';
import { StorageService } from './storage.service';

@Module({
  controllers: [LocalUploadsController],
  providers: [StorageService],
  exports: [StorageService],
})
export class StorageModule {}

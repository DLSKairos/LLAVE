import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { StorageModule } from '../storage/storage.module';
import { TimelineModule } from '../timeline/timeline.module';
import { ServiceBillsController } from './services-bills.controller';
import { ServiceBillsService } from './services-bills.service';

@Module({
  imports: [AiModule, NotificationsModule, StorageModule, TimelineModule],
  controllers: [ServiceBillsController],
  providers: [ServiceBillsService],
  exports: [ServiceBillsService],
})
export class ServiceBillsModule {}

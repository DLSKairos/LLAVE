import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { IpcModule } from '../ipc/ipc.module';
import { MailModule } from '../notifications/mail/mail.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { StorageModule } from '../storage/storage.module';
import { TimelineModule } from '../timeline/timeline.module';
import { ContractPdfService } from './contracts-pdf.service';
import { ContractsController } from './contracts.controller';
import { ContractsService } from './contracts.service';

@Module({
  imports: [AiModule, IpcModule, MailModule, NotificationsModule, StorageModule, TimelineModule],
  controllers: [ContractsController],
  providers: [ContractsService, ContractPdfService],
  exports: [ContractsService],
})
export class ContractsModule {}

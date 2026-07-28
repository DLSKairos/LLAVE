import { Module } from '@nestjs/common';
import { MailModule } from '../notifications/mail/mail.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { StorageModule } from '../storage/storage.module';
import { TimelineModule } from '../timeline/timeline.module';
import { EpaycoService } from './epayco.service';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { ReceiptPdfService } from './receipt-pdf.service';

@Module({
  imports: [MailModule, NotificationsModule, StorageModule, TimelineModule],
  controllers: [PaymentsController],
  providers: [PaymentsService, EpaycoService, ReceiptPdfService],
  exports: [PaymentsService],
})
export class PaymentsModule {}

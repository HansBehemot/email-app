import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { EmailsService } from './emails.service';
import { EmailsController } from './emails.controller';
import { EmailProcessor } from './email.processor';
import { EmailsGateway } from './emails.gateway';
import { Email } from './email.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Email]),
    BullModule.registerQueue({ name: 'emails' }),
  ],
  providers: [EmailsService, EmailProcessor, EmailsGateway],
  controllers: [EmailsController],
})
export class EmailsModule {}

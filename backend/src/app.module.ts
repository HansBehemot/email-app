import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { EmailsModule } from './emails/emails.module';
import { Email } from './emails/email.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      entities: [Email],
      synchronize: true,
    }),
    BullModule.forRoot({
      url: process.env.REDIS_URL,
      redis: { tls: {} },
    }),
    EmailsModule,
  ],
})
export class AppModule {}

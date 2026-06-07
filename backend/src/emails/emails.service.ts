import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import { Email } from './email.entity';

@Injectable()
export class EmailsService {
  constructor(
    @InjectRepository(Email)
    private readonly emailRepository: Repository<Email>,
    @InjectQueue('emails')
    private readonly emailQueue: Queue,
  ) {}

  async send(userId: string, to: string, subject: string, body: string): Promise<Email> {
    const email = this.emailRepository.create({ userId, to, subject, body });
    await this.emailRepository.save(email);

    await this.emailQueue.add('send', { emailId: email.id }, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
    });

    return email;
  }

  async retry(id: number): Promise<Email> {
    const email = await this.emailRepository.findOneBy({ id });
    if (!email) throw new Error('Email nie istnieje');

    email.status = 'pending';
    await this.emailRepository.save(email);

    await this.emailQueue.add('send', { emailId: email.id }, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
    });

    return email;
  }

  async delete(id: number): Promise<void> {
    await this.emailRepository.delete(id);
  }

  async findAll(userId: string, status?: string, page = 1, limit = 5) {
    const [items, total] = await this.emailRepository.findAndCount({
      where: status ? { userId, status: status as Email['status'] } : { userId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, totalPages: Math.ceil(total / limit) };
  }
}

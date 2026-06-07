import { Processor, Process, OnQueueFailed } from '@nestjs/bull';
import type { Job } from 'bull';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Resend } from 'resend';
import { Email } from './email.entity';
import { EmailsGateway } from './emails.gateway';

@Processor('emails')
export class EmailProcessor {
  private readonly resend: Resend;

  constructor(
    @InjectRepository(Email)
    private readonly emailRepository: Repository<Email>,
    private readonly emailsGateway: EmailsGateway,
  ) {
    this.resend = new Resend(process.env.RESEND_API_KEY);
  }

  @Process('send')
  async handleSend(job: Job<{ emailId: number }>) {
    const email = await this.emailRepository.findOneBy({ id: job.data.emailId });
    if (!email) return;

    await this.resend.emails.send({
      from: 'onboarding@resend.dev',
      to: email.to,
      subject: email.subject,
      html: `<p>${email.body}</p>`,
    });

    console.log(`Wysłano email do: ${email.to} | Temat: ${email.subject}`);

    email.status = 'sent';
    await this.emailRepository.save(email);

    this.emailsGateway.emitStatusUpdate(email.id, email.status, email.userId);
  }

  @OnQueueFailed()
  async handleFailed(job: Job<{ emailId: number }>, error: Error) {
    const maxAttempts = job.opts.attempts ?? 1;
    const isLastAttempt = job.attemptsMade >= maxAttempts;

    console.error(`Próba ${job.attemptsMade}/${maxAttempts} nieudana: ${error.message}`);

    if (isLastAttempt) {
      const email = await this.emailRepository.findOneBy({ id: job.data.emailId });
      if (email) {
        email.status = 'failed';
        await this.emailRepository.save(email);
        this.emailsGateway.emitStatusUpdate(email.id, email.status, email.userId);
      }
    }
  }
}

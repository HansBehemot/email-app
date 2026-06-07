import { Controller, Post, Get, Delete, Body, Param, Headers, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBody, ApiResponse } from '@nestjs/swagger';
import { EmailsService } from './emails.service';
import { CreateEmailDto } from './dto/create-email.dto';

@ApiTags('emails')
@Controller('emails')
export class EmailsController {
  constructor(private readonly emailsService: EmailsService) {}

  @Post()
  @ApiOperation({ summary: 'Wyślij email' })
  @ApiBody({
    schema: {
      example: { to: 'jan@example.com', subject: 'Temat', body: 'Treść wiadomości' },
    },
  })
  @ApiResponse({ status: 201, description: 'Email dodany do kolejki' })
  send(
    @Headers('x-user-id') userId: string,
    @Body() body: CreateEmailDto,
  ) {
    return this.emailsService.send(userId, body.to, body.subject, body.body);
  }

  @Post(':id/retry')
  @ApiOperation({ summary: 'Ponów wysyłanie emaila' })
  @ApiResponse({ status: 201, description: 'Email dodany ponownie do kolejki' })
  retry(@Param('id') id: string) {
    return this.emailsService.retry(Number(id));
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Usuń email' })
  @ApiResponse({ status: 200, description: 'Email usunięty' })
  delete(@Param('id') id: string) {
    return this.emailsService.delete(Number(id));
  }

  @Get()
  @ApiOperation({ summary: 'Pobierz historię emaili' })
  @ApiResponse({ status: 200, description: 'Lista wszystkich emaili' })
  findAll(
    @Headers('x-user-id') userId: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.emailsService.findAll(userId, status, Number(page) || 1, Number(limit) || 5);
  }
}

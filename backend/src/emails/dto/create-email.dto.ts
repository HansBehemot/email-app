import { IsEmail, IsString, MinLength } from 'class-validator';

export class CreateEmailDto {
  @IsEmail({}, { message: 'Nieprawidłowy adres email' })
  to: string;

  @IsString()
  @MinLength(1, { message: 'Temat jest wymagany' })
  subject: string;

  @IsString()
  @MinLength(10, { message: 'Treść musi mieć minimum 10 znaków' })
  body: string;
}

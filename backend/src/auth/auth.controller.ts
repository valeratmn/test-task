import { Body, Controller, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { token, user } = await this.auth.loginOrRegister(
      dto.username,
      dto.password,
    );
    res.cookie('token', token, { httpOnly: true, sameSite: 'lax' });
    return { id: user.id, username: user.username, role: user.role };
  }
}

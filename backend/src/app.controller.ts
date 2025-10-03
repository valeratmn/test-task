import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { AppService } from './app.service';
import { JwtCookieAuthGuard } from './auth/jwt.guard';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @UseGuards(JwtCookieAuthGuard)
  @Get('me')
  me(@Req() req: any) {
    return { id: req.user.sub, username: req.user.username, role: req.user.role };
  }
}

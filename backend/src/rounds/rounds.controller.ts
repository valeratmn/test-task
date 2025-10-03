import { Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { RoundsService } from './rounds.service';
import { JwtCookieAuthGuard } from '../auth/jwt.guard';
import { Role } from '../entities/role.enum';

@Controller('rounds')
export class RoundsController {
  constructor(private readonly rounds: RoundsService) {}

  @Get()
  async list() {
    return this.rounds.list();
  }

  @UseGuards(JwtCookieAuthGuard)
  @Post()
  async create(@Req() req: any) {
    return this.rounds.createRound({ role: req.user.role as Role });
  }

  @UseGuards(JwtCookieAuthGuard)
  @Post(':id/tap')
  async tap(@Param('id') id: string, @Req() req: any) {
    return this.rounds.tap(id, { sub: req.user.sub as string, role: req.user.role as Role });
  }

  @UseGuards(JwtCookieAuthGuard)
  @Get(':id')
  async get(@Param('id') id: string, @Req() req: any) {
    return this.rounds.getRound(id, req.user?.sub as string);
  }
}




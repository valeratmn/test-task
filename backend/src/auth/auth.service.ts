import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { Role } from '../entities/role.enum';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly jwt: JwtService,
  ) {}

  private resolveRole(username: string): Role {
    if (username === 'admin') return Role.ADMIN;
    if (username === 'Никита' || username === 'Никита'.normalize('NFC'))
      return Role.NIKITA;
    return Role.SURVIVOR;
  }

  async loginOrRegister(
    username: string,
    password: string,
  ): Promise<{ token: string; user: User }> {
    const existing = await this.users.findOne({ where: { username } });
    if (!existing) {
      const passwordHash = await bcrypt.hash(password, 10);
      const user = this.users.create({
        username,
        passwordHash,
        role: this.resolveRole(username),
      });
      await this.users.save(user);
      const token = await this.jwt.signAsync({
        sub: user.id,
        username: user.username,
        role: user.role,
      });
      return { token, user };
    }
    const ok = await bcrypt.compare(password, existing.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const token = await this.jwt.signAsync({
      sub: existing.id,
      username: existing.username,
      role: existing.role,
    });
    return { token, user: existing };
  }
}

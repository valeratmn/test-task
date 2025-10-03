import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { JwtService } from '@nestjs/jwt';
import { Role } from '../entities/role.enum';
import { UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcryptjs';

describe('AuthService', () => {
  let service: AuthService;
  let usersRepo: Repository<User>;
  let jwtService: JwtService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            signAsync: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    usersRepo = module.get<Repository<User>>(getRepositoryToken(User));
    jwtService = module.get<JwtService>(JwtService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('resolveRole', () => {
    it('should assign ADMIN role if username is "admin"', async () => {
      jest.spyOn(usersRepo, 'findOne').mockResolvedValue(null);
      const mockUser = { id: '1', username: 'admin', role: Role.ADMIN } as User;
      jest.spyOn(usersRepo, 'create').mockReturnValue(mockUser);
      jest.spyOn(usersRepo, 'save').mockResolvedValue(mockUser);
      jest.spyOn(jwtService, 'signAsync').mockResolvedValue('token');

      const result = await service.loginOrRegister('admin', 'pass');

      expect(result.user.role).toBe(Role.ADMIN);
    });

    it('should assign NIKITA role if username is "Никита"', async () => {
      jest.spyOn(usersRepo, 'findOne').mockResolvedValue(null);
      const mockUser = { id: '2', username: 'Никита', role: Role.NIKITA } as User;
      jest.spyOn(usersRepo, 'create').mockReturnValue(mockUser);
      jest.spyOn(usersRepo, 'save').mockResolvedValue(mockUser);
      jest.spyOn(jwtService, 'signAsync').mockResolvedValue('token');

      const result = await service.loginOrRegister('Никита', 'pass');

      expect(result.user.role).toBe(Role.NIKITA);
    });

    it('should assign SURVIVOR role for regular users', async () => {
      jest.spyOn(usersRepo, 'findOne').mockResolvedValue(null);
      const mockUser = { id: '3', username: 'john', role: Role.SURVIVOR } as User;
      jest.spyOn(usersRepo, 'create').mockReturnValue(mockUser);
      jest.spyOn(usersRepo, 'save').mockResolvedValue(mockUser);
      jest.spyOn(jwtService, 'signAsync').mockResolvedValue('token');

      const result = await service.loginOrRegister('john', 'pass');

      expect(result.user.role).toBe(Role.SURVIVOR);
    });
  });

  describe('loginOrRegister', () => {
    it('should register new user if not exists', async () => {
      jest.spyOn(usersRepo, 'findOne').mockResolvedValue(null);
      const mockUser = { id: '1', username: 'newuser', role: Role.SURVIVOR, passwordHash: 'hash' } as User;
      jest.spyOn(usersRepo, 'create').mockReturnValue(mockUser);
      jest.spyOn(usersRepo, 'save').mockResolvedValue(mockUser);
      jest.spyOn(jwtService, 'signAsync').mockResolvedValue('jwt-token');

      const result = await service.loginOrRegister('newuser', 'password123');

      expect(result.token).toBe('jwt-token');
      expect(result.user).toEqual(mockUser);
      expect(usersRepo.save).toHaveBeenCalled();
    });

    it('should login existing user with correct password', async () => {
      const hashedPassword = await bcrypt.hash('correctpass', 10);
      const existingUser = { id: '1', username: 'existing', role: Role.SURVIVOR, passwordHash: hashedPassword } as User;
      jest.spyOn(usersRepo, 'findOne').mockResolvedValue(existingUser);
      jest.spyOn(jwtService, 'signAsync').mockResolvedValue('jwt-token');

      const result = await service.loginOrRegister('existing', 'correctpass');

      expect(result.token).toBe('jwt-token');
      expect(result.user).toEqual(existingUser);
    });

    it('should throw UnauthorizedException for incorrect password', async () => {
      const hashedPassword = await bcrypt.hash('correctpass', 10);
      const existingUser = { id: '1', username: 'existing', role: Role.SURVIVOR, passwordHash: hashedPassword } as User;
      jest.spyOn(usersRepo, 'findOne').mockResolvedValue(existingUser);

      await expect(service.loginOrRegister('existing', 'wrongpass')).rejects.toThrow(UnauthorizedException);
    });
  });
});


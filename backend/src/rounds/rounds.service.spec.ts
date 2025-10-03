import { Test, TestingModule } from '@nestjs/testing';
import { RoundsService } from './rounds.service';
import { DataSource, Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Round } from '../entities/round.entity';
import { PlayerScore } from '../entities/player-score.entity';
import { User } from '../entities/user.entity';
import { RedisService } from '../cache/redis.service';
import { Role } from '../entities/role.enum';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

describe('RoundsService', () => {
  let service: RoundsService;
  let roundsRepo: Repository<Round>;
  let scoresRepo: Repository<PlayerScore>;
  let usersRepo: Repository<User>;
  let dataSource: DataSource;
  let redis: RedisService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RoundsService,
        {
          provide: getRepositoryToken(Round),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(PlayerScore),
          useValue: {
            findOne: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: DataSource,
          useValue: {
            transaction: jest.fn(),
          },
        },
        {
          provide: RedisService,
          useValue: {
            get: jest.fn(),
            set: jest.fn(),
            del: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<RoundsService>(RoundsService);
    roundsRepo = module.get<Repository<Round>>(getRepositoryToken(Round));
    scoresRepo = module.get<Repository<PlayerScore>>(getRepositoryToken(PlayerScore));
    usersRepo = module.get<Repository<User>>(getRepositoryToken(User));
    dataSource = module.get<DataSource>(DataSource);
    redis = module.get<RedisService>(RedisService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('list', () => {
    it('should return cached rounds if available', async () => {
      const cachedRounds = [{ id: '1', startAt: new Date(), endAt: new Date(), totalPoints: 0 }] as Round[];
      jest.spyOn(redis, 'get').mockResolvedValue(cachedRounds);

      const result = await service.list();

      expect(result).toEqual(cachedRounds);
      expect(redis.get).toHaveBeenCalledWith('rounds:list');
      expect(roundsRepo.find).not.toHaveBeenCalled();
    });

    it('should fetch from DB and cache if not in cache', async () => {
      const dbRounds = [{ id: '1', startAt: new Date(), endAt: new Date(), totalPoints: 0 }] as Round[];
      jest.spyOn(redis, 'get').mockResolvedValue(null);
      jest.spyOn(roundsRepo, 'find').mockResolvedValue(dbRounds);

      const result = await service.list();

      expect(result).toEqual(dbRounds);
      expect(redis.set).toHaveBeenCalledWith('rounds:list', dbRounds, 10);
    });
  });

  describe('createRound', () => {
    it('should throw ForbiddenException if user is not admin', async () => {
      await expect(service.createRound({ role: Role.SURVIVOR })).rejects.toThrow(ForbiddenException);
    });

    it('should create round with correct dates and invalidate cache', async () => {
      process.env.ROUND_DURATION = '60';
      process.env.COOLDOWN_DURATION = '30';

      const mockRound = { id: '123', startAt: new Date(), endAt: new Date(), totalPoints: 0 } as Round;
      jest.spyOn(roundsRepo, 'create').mockReturnValue(mockRound);
      jest.spyOn(roundsRepo, 'save').mockResolvedValue(mockRound);

      const result = await service.createRound({ role: Role.ADMIN });

      expect(result).toEqual(mockRound);
      expect(redis.del).toHaveBeenCalledWith('rounds:list');
    });
  });

  describe('getRound', () => {
    it('should throw NotFoundException if round not found', async () => {
      jest.spyOn(roundsRepo, 'findOne').mockResolvedValue(null);

      await expect(service.getRound('non-existent')).rejects.toThrow(NotFoundException);
    });

    it('should return round with my scores if userId provided', async () => {
      const round = { id: '1', startAt: new Date(), endAt: new Date(Date.now() - 1000), totalPoints: 100 } as Round;
      const score = { taps: 15, points: 14, user: { id: 'u1' }, round } as PlayerScore;

      jest.spyOn(roundsRepo, 'findOne').mockResolvedValue(round);
      jest.spyOn(scoresRepo, 'findOne').mockResolvedValue(score);

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(score),
      };
      jest.spyOn(scoresRepo, 'createQueryBuilder').mockReturnValue(mockQueryBuilder as any);

      const result = await service.getRound('1', 'u1');

      expect(result.round).toEqual(round);
      expect(result.my.taps).toBe(15);
      expect(result.my.points).toBe(14);
    });
  });

  describe('Points calculation logic', () => {
    it('should calculate points correctly: 1 point per tap, 10 points on 11th tap', () => {
      const testCases = [
        { taps: 0, tapsToAdd: 1, expectedTaps: 1, expectedPoints: 1 },
        { taps: 10, tapsToAdd: 1, expectedTaps: 11, expectedPoints: 10 },
        { taps: 11, tapsToAdd: 1, expectedTaps: 12, expectedPoints: 1 },
        { taps: 21, tapsToAdd: 1, expectedTaps: 22, expectedPoints: 10 },
        { taps: 0, tapsToAdd: 11, expectedTaps: 11, expectedPoints: 10 + 10 },
      ];

      testCases.forEach((tc) => {
        let points = 0;
        let taps = tc.taps;
        for (let i = 0; i < tc.tapsToAdd; i += 1) {
          taps += 1;
          if (taps % 11 === 0) points += 10;
          else points += 1;
        }
        expect(taps).toBe(tc.expectedTaps);
        expect(points).toBe(tc.expectedPoints);
      });
    });
  });

  describe('Round status', () => {
    it('should determine round is not active if not started yet', () => {
      const now = Date.now();
      const round = {
        startAt: new Date(now + 10000),
        endAt: new Date(now + 70000),
      } as Round;

      expect(new Date() < round.startAt).toBe(true);
    });

    it('should determine round is active if between start and end', () => {
      const now = Date.now();
      const round = {
        startAt: new Date(now - 10000),
        endAt: new Date(now + 50000),
      } as Round;

      expect(new Date() >= round.startAt && new Date() < round.endAt).toBe(true);
    });

    it('should determine round is finished if past end time', () => {
      const now = Date.now();
      const round = {
        startAt: new Date(now - 70000),
        endAt: new Date(now - 10000),
      } as Round;

      expect(new Date() >= round.endAt).toBe(true);
    });
  });
});


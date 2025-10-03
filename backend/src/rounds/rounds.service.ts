import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Round } from '../entities/round.entity';
import { PlayerScore } from '../entities/player-score.entity';
import { User } from '../entities/user.entity';
import { Role } from '../entities/role.enum';
import { RedisService } from '../cache/redis.service';

@Injectable()
export class RoundsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Round) private readonly rounds: Repository<Round>,
    @InjectRepository(PlayerScore) private readonly scores: Repository<PlayerScore>,
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly redis: RedisService,
  ) {}

  private getDurations() {
    const roundSeconds = Number(process.env.ROUND_DURATION ?? 60);
    const cooldownSeconds = Number(process.env.COOLDOWN_DURATION ?? 30);
    return { roundSeconds, cooldownSeconds };
  }

  async list(): Promise<Round[]> {
    const cacheKey = 'rounds:list';
    const cached = await this.redis.get<Round[]>(cacheKey);
    if (cached) return cached;

    const rounds = await this.rounds.find({ order: { startAt: 'DESC' } });
    await this.redis.set(cacheKey, rounds, 10);
    return rounds;
  }

  async createRound(requestUser: { role: Role }): Promise<Round> {
    if (requestUser.role !== Role.ADMIN) throw new ForbiddenException('Only admin');
    const { roundSeconds, cooldownSeconds } = this.getDurations();
    const now = new Date();
    const startAt = new Date(now.getTime() + cooldownSeconds * 1000);
    const endAt = new Date(startAt.getTime() + roundSeconds * 1000);
    const round = this.rounds.create({ startAt, endAt, totalPoints: 0 });
    const saved = await this.rounds.save(round);
    await this.redis.del('rounds:list');
    return saved;
  }

  async getRound(id: string, userId?: string) {
    const round = await this.rounds.findOne({ where: { id } });
    if (!round) throw new NotFoundException('Round not found');
    let my = { taps: 0, points: 0 };
    if (userId) {
      const score = await this.scores.findOne({ where: { round: { id }, user: { id: userId } }, relations: ['user', 'round'] });
      if (score) {
        my = { taps: score.taps, points: score.points };
      }
    }
    let winner: { userId: string; username: string; points: number } | null = null;
    if (new Date() >= round.endAt) {
      const top = await this.scores
        .createQueryBuilder('s')
        .leftJoinAndSelect('s.user', 'u')
        .where('s.roundId = :roundId', { roundId: id })
        .orderBy('s.points', 'DESC')
        .addOrderBy('s.updatedAt', 'ASC')
        .getOne();
      if (top && top.user) {
        winner = { userId: top.user.id, username: top.user.username, points: top.points };
      }
    }
    return { round, my, winner };
  }

  private ensureActive(round: Round) {
    const now = new Date();
    if (!(now >= round.startAt && now < round.endAt)) {
      throw new BadRequestException('Round not active');
    }
  }

  private computeNewPoints(currentTaps: number, tapsToAdd: number): { taps: number; pointsDelta: number } {
    let pointsDelta = 0;
    let taps = currentTaps;
    for (let i = 0; i < tapsToAdd; i += 1) {
      taps += 1;
      if (taps % 11 === 0) pointsDelta += 10;
      else pointsDelta += 1;
    }
    return { taps, pointsDelta };
  }

  async tap(roundId: string, requester: { sub: string; role: Role }): Promise<{ myPoints: number; myTaps: number }> {
    return this.dataSource.transaction(async (manager) => {
      const round = await manager.findOne(Round, { where: { id: roundId }, lock: { mode: 'pessimistic_write' } });
      if (!round) throw new NotFoundException('Round not found');
      this.ensureActive(round);

      const user = await manager.findOne(User, { where: { id: requester.sub } });
      if (!user) throw new NotFoundException('User not found');

      let score = await manager.findOne(PlayerScore, {
        where: { round: { id: round.id }, user: { id: user.id } },
        lock: { mode: 'pessimistic_write' },
        relations: ['user', 'round'],
      });
      if (!score) {
        score = manager.create(PlayerScore, { round, user, taps: 0, points: 0 });
        await manager.save(score);
      }

      const beforeTaps = score.taps;
      const { taps, pointsDelta } = this.computeNewPoints(beforeTaps, 1);

      const effectiveDelta = requester.role === Role.NIKITA ? 0 : pointsDelta;

      score.taps = taps;
      score.points += effectiveDelta;
      await manager.save(score);

      round.totalPoints += effectiveDelta;
      await manager.save(round);

      return { myPoints: score.points, myTaps: score.taps };
    });
  }
}




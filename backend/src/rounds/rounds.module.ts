import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Round } from '../entities/round.entity';
import { PlayerScore } from '../entities/player-score.entity';
import { User } from '../entities/user.entity';
import { RoundsService } from './rounds.service';
import { RoundsController } from './rounds.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Round, PlayerScore, User])],
  providers: [RoundsService],
  controllers: [RoundsController],
})
export class RoundsModule {}




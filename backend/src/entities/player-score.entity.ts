import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Round } from './round.entity';

@Entity('player_scores')
@Unique('uq_player_round', ['user', 'round'])
export class PlayerScore {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => User, (user) => user.scores, { eager: false, onDelete: 'CASCADE' })
  user!: User;

  @Index()
  @ManyToOne(() => Round, (round) => round.playerScores, { eager: false, onDelete: 'CASCADE' })
  round!: Round;

  @Column({ type: 'integer', default: 0 })
  taps!: number;

  @Column({ type: 'integer', default: 0 })
  points!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}




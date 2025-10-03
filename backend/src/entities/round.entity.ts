import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { PlayerScore } from './player-score.entity';

@Entity('rounds')
export class Round {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @Index()
  @Column({ type: 'timestamptz' })
  startAt!: Date;

  @Index()
  @Column({ type: 'timestamptz' })
  endAt!: Date;

  @Column({ type: 'integer', default: 0 })
  totalPoints!: number;

  @OneToMany(() => PlayerScore, (score) => score.round, { cascade: true })
  playerScores!: PlayerScore[];

  @UpdateDateColumn()
  updatedAt!: Date;
}




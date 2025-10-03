import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSourceOptions } from 'typeorm';
import { User } from './entities/user.entity';
import { Round } from './entities/round.entity';
import { PlayerScore } from './entities/player-score.entity';
import { AuthModule } from './auth/auth.module';
import { RoundsModule } from './rounds/rounds.module';
import { CacheModule } from './cache/cache.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CacheModule,
    TypeOrmModule.forRootAsync({
      useFactory: (): DataSourceOptions => {
        const useUrl = process.env.DATABASE_URL?.length;
        if (useUrl) {
          return {
            type: 'postgres',
            url: process.env.DATABASE_URL!,
            ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
            synchronize: true,
            entities: [User, Round, PlayerScore],
          } as DataSourceOptions;
        }
        return {
          type: 'postgres',
          host: process.env.DB_HOST ?? 'localhost',
          port: Number(process.env.DB_PORT ?? 5432),
          username: process.env.DB_USER ?? 'postgres',
          password: process.env.DB_PASSWORD ?? 'postgres',
          database: process.env.DB_NAME ?? 'guss',
          synchronize: true,
          entities: [User, Round, PlayerScore],
        } as DataSourceOptions;
      },
    }),
    AuthModule,
    RoundsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

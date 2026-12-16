import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from '../users/users.module.js';
import { TeamsController } from './controllers/teams.controller.js';
import { TeamsRepository } from './repositories/teams.repository.js';
import { Team, TeamSchema } from './schemas/team.schema.js';
import { TeamsService } from './services/teams.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Team.name, schema: TeamSchema }]),
    UsersModule,
  ],
  controllers: [TeamsController],
  providers: [TeamsRepository, TeamsService],
  exports: [TeamsRepository, TeamsService],
})
export class TeamsModule {}

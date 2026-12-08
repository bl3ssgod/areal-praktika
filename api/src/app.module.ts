import { Module } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { DirectoryController } from './directory.controller';
import { DirectoryService } from './directory.service';

@Module({
  controllers: [DirectoryController],
  providers: [DirectoryService, DatabaseService],
})
export class AppModule {}

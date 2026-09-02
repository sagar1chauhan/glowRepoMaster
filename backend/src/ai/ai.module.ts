import { Module } from '@nestjs/common';
import { AiController } from './controllers/ai.controller';
import { AiService } from './services/ai.service';
import { EmbeddingService } from './services/embedding.service';
import { RagService } from './services/rag.service';
import { DatabaseModule } from '../database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [AiController],
  providers: [AiService, EmbeddingService, RagService],
  exports: [AiService],
})
export class AiModule {}

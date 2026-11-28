import { Module } from '@nestjs/common';
import { TraceService } from './trace.service';
import { BudgetService } from '../budget/budget.service';
import { ModelsService } from '../models/models.service';
import { ModelsController } from '../models/models.controller';
import { AiCallController } from '../ai-call/ai-call.controller';
import { DocumentsController } from '../ai-call/documents.controller';

@Module({
  providers: [TraceService, BudgetService, ModelsService],
  controllers: [AiCallController, DocumentsController, ModelsController],
})
export class TraceModule {}

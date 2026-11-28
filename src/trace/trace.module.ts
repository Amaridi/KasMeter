import { Module } from '@nestjs/common';
import { TraceService } from './trace.service';
import { BudgetService } from '../budget/budget.service';
import { ModelsService } from '../models/models.service';
import { ModelsController } from '../models/models.controller';
import { AiCallController } from '../ai-call/ai-call.controller';

@Module({
  providers: [TraceService, BudgetService, ModelsService],
  controllers: [AiCallController, ModelsController],
})
export class TraceModule {}

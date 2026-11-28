import { Module } from '@nestjs/common';
import { TraceService } from './trace.service';
import { IntegrityService } from './integrity.service';
import { BudgetService } from '../budget/budget.service';
import { ModelsService } from '../models/models.service';
import { ModelsController } from '../models/models.controller';
import { AiCallController } from '../ai-call/ai-call.controller';
import { IntegrityController } from '../ai-call/integrity.controller';

@Module({
  providers: [TraceService, IntegrityService, BudgetService, ModelsService],
  controllers: [AiCallController, IntegrityController, ModelsController],
})
export class TraceModule {}

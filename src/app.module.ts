import { Module } from '@nestjs/common';
import { KaspaModule } from './kaspa/kaspa.module';
import { TraceModule } from './trace/trace.module';

@Module({ imports: [KaspaModule, TraceModule] })
export class AppModule {}

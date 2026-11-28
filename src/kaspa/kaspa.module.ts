import { Global, Module } from '@nestjs/common';
import { KaspaService } from './kaspa.service';
import { KaspaController } from './kaspa.controller';

@Global()
@Module({ providers: [KaspaService], controllers: [KaspaController], exports: [KaspaService] })
export class KaspaModule {}

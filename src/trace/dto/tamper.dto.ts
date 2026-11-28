import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, Min } from 'class-validator';

export class TamperDto {
  @ApiProperty({ example: 99, description: 'Nouveau coût (€) écrit dans la trace stockée, sans toucher à la blockchain' })
  @IsNumber() @Min(0) cout: number;
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class AiCallDto {
  @ApiProperty({ example: 'alice' }) @IsString() @IsNotEmpty() collaborateur: string;
  @ApiProperty({ example: 'juridique', description: 'Équipe du collaborateur (porte le budget)' })
  @IsString() @IsNotEmpty() equipe: string;
  @ApiProperty({ example: 'Boulangerie Martin' }) @IsString() @IsNotEmpty() client: string;
  @ApiProperty({ example: 'DOS-2026-042' }) @IsString() @IsNotEmpty() dossier: string;
  @ApiProperty({ example: 'anthropic/claude-sonnet-5.5' }) @IsString() @IsNotEmpty() modele: string;
  @ApiProperty({ example: 'Résume le bail commercial ci-joint et liste les clauses à risque.' })
  @IsString() @IsNotEmpty() prompt: string;
  @ApiPropertyOptional({ example: 1, description: 'Coût en €. Si absent : estimé via les prix OpenRouter du modèle.' })
  @IsOptional() @IsNumber() @Min(0) coutEstime?: number;
}

export class VerifyDto {
  @ApiProperty() @IsString() @IsNotEmpty() txHash: string;
  @ApiProperty({ description: 'Le prompt original, détenu par le cabinet' }) @IsString() @IsNotEmpty() prompt: string;
}

export class BudgetDto {
  @ApiProperty({ example: 50 }) @IsNumber() @Min(0) montant: number;
}

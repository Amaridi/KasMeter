import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsNotEmpty, IsNumber, IsOptional, IsString, Matches, Min, ValidateNested } from 'class-validator';

export class DocumentDto {
  @ApiProperty({ example: 'contrat-logistix.pdf' }) @IsString() @IsNotEmpty() nom: string;
  @ApiProperty({ example: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', description: 'SHA-256 du fichier (64 hex), calculé dans le navigateur' })
  @Transform(({ value }) => (typeof value === 'string' ? value.toLowerCase() : value))
  @IsString() @Matches(/^[0-9a-f]{64}$/, { message: 'sha256 doit faire 64 caractères hexadécimaux' }) sha256: string;
}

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
  @ApiPropertyOptional({ type: [DocumentDto], maxItems: 5, description: 'Empreintes des pièces jointes (au plus 5). Le fichier ne quitte jamais le poste.' })
  @IsOptional() @IsArray() @ArrayMaxSize(5) @ValidateNested({ each: true }) @Type(() => DocumentDto) documents?: DocumentDto[];
}

export class VerifyDto {
  @ApiProperty() @IsString() @IsNotEmpty() txHash: string;
  @ApiProperty({ description: 'Le prompt original, détenu par le cabinet' }) @IsString() @IsNotEmpty() prompt: string;
}

export class BudgetDto {
  @ApiProperty({ example: 50 }) @IsNumber() @Min(0) montant: number;
}

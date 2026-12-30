import {
  IsEnum,
  IsInt,
  IsUrl,
  ValidateIf,
  MaxLength,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';
import {
  AssessmentDomain,
  ItemIntendedDifficulty,
  ItemReviewStatus,
  PsychometricItemStatus,
} from '@prisma/client';

export class CreateItemDto {
  @IsEnum(AssessmentDomain)
  domain!: AssessmentDomain;
  @IsOptional()
  @IsString()
  subdomain?: string;

  @IsOptional()
  @IsString()
  itemFamily?: string;

  @IsOptional()
  @IsString()
  stimulusType?: string;

  @IsOptional()
  @IsString()
  scoringRule?: string;

  @IsOptional()
  @IsEnum(ItemIntendedDifficulty)
  intendedDifficulty?: ItemIntendedDifficulty;

  @IsOptional()
  @IsInt()
  @IsPositive()
  estimatedResponseTimeSec?: number;

  @IsOptional()
  @IsString()
  cognitiveProcess?: string;

  @IsOptional()
  @IsString()
  itemRationale?: string;

  @IsOptional()
  distractorRationale?: unknown;

  @IsOptional()
  @IsEnum(ItemReviewStatus)
  reviewStatus?: ItemReviewStatus;

  @IsOptional()
  @IsEnum(PsychometricItemStatus)
  psychometricStatus?: PsychometricItemStatus;
  @IsString()
  @IsNotEmpty()
  prompt!: string;

  @IsString()
  @IsNotEmpty()
  itemType!: string;

  @IsOptional()
  options?: unknown;

  @IsOptional()
  correctAnswer?: unknown;

  @IsOptional()
  @IsString()
  difficulty?: string;
  @IsOptional()
  @ValidateIf(
    (_o, value: unknown) =>
      typeof value !== 'string' || !/^graphic:[0-9a-f-]{36}$/.test(value),
  )
  @IsUrl({ protocols: ['https'], require_protocol: true, disallow_auth: true })
  @MaxLength(2048)
  imageUrl?: string;
  @IsOptional() @IsString() @MaxLength(500) imageAlt?: string;
}

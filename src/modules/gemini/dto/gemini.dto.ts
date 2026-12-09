import { IsNumber, IsOptional, IsString } from 'class-validator'

// Body types of the recommendations routes (class-validator decorators are not run: the global pipe is Zod)
export class RecommendationsMultipartDto {
  @IsOptional()
  @IsString()
  limit?: string

  @IsOptional()
  @IsString()
  useServiceAccount?: string
}

// === Saved recommendations APIs ===
export class ListSavedRecommendationsQueryDto {
  @IsOptional()
  @IsString()
  status?: 'PENDING' | 'DONE' | 'DISMISSED'

  @IsOptional()
  @IsNumber()
  limit?: number
}

export class UpdateRecommendationStatusDto {
  @IsString()
  status: 'DONE' | 'DISMISSED'
}

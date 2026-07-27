import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { ArrayMaxSize, IsArray, IsEnum, IsInt, IsOptional, IsString, Max, Min, MinLength } from "class-validator";

export enum GenerationDifficulty {
  EASY = "EASY",
  MEDIUM = "MEDIUM",
  HARD = "HARD",
  EXPERT = "EXPERT",
}

export class CreateGenerationDto {
  @ApiPropertyOptional({ example: "Bóng Tối Trên Cầu Cảng" })
  @IsOptional() @IsString() @MinLength(4) title?: string;

  @ApiProperty({ example: "mất tích trên đảo" })
  @IsString() @MinLength(3) theme!: string;

  @ApiProperty({ example: "trạm nghiên cứu ngoài khơi" })
  @IsString() @MinLength(3) setting!: string;

  @ApiProperty({ example: "maritime noir" })
  @IsString() @MinLength(3) tone!: string;

  @ApiProperty({ enum: GenerationDifficulty })
  @IsEnum(GenerationDifficulty) difficulty!: GenerationDifficulty;

  @ApiProperty({ minimum: 20, maximum: 240, example: 75 })
  @IsInt() @Min(20) @Max(240) estimatedTime!: number;

  @ApiProperty({ example: "mốc thời gian được tạo bởi tín hiệu tự động" })
  @IsString() @MinLength(5) twist!: string;

  @ApiProperty({ type: [String], example: ["single murderer", "no supernatural solution"] })
  @IsArray() @ArrayMaxSize(12) @IsString({ each: true }) constraints!: string[];
}

import { ApiProperty } from "@nestjs/swagger";
import { IsObject } from "class-validator";

export class UpdateCaseDraftDto {
  @ApiProperty({ description: "A complete Case Package v2 document" })
  @IsObject()
  package!: Record<string, unknown>;
}

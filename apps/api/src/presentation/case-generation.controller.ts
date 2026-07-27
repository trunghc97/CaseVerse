import { Body, Controller, Get, Param, Patch, Post } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { CaseGenerationService } from "../application/case-generation.service";
import type { GenerationBrief } from "../domain/generation.entity";
import { CreateGenerationDto } from "./dto/create-generation.dto";
import { UpdateCaseDraftDto } from "./dto/update-case-draft.dto";

@ApiTags("case-studio")
@Controller()
export class CaseGenerationController {
  constructor(private readonly generation: CaseGenerationService) {}

  @Post("case-generations")
  @ApiOperation({ summary: "Start a staged AI case generation job" })
  create(@Body() input: CreateGenerationDto) {
    return this.generation.create(input as GenerationBrief);
  }

  @Get("case-generations/:jobId")
  @ApiOperation({ summary: "Read generation progress, validation and telemetry" })
  job(@Param("jobId") jobId: string) {
    return this.generation.getJob(jobId);
  }

  @Post("case-generations/:jobId/retry")
  @ApiOperation({ summary: "Resume a failed job without repeating completed stages" })
  retry(@Param("jobId") jobId: string) {
    return this.generation.retry(jobId);
  }

  @Get("case-drafts/:draftId")
  @ApiOperation({ summary: "Load a generated Case Package draft" })
  draft(@Param("draftId") draftId: string) {
    return this.generation.getDraft(draftId);
  }

  @Get("case-drafts/:draftId/preview")
  @ApiOperation({ summary: "Load an isolated draft for engine playtest preview" })
  preview(@Param("draftId") draftId: string) {
    return this.generation.getDraft(draftId);
  }

  @Patch("case-drafts/:draftId")
  @ApiOperation({ summary: "Save a complete edited Case Package as a new draft revision" })
  update(@Param("draftId") draftId: string, @Body() input: UpdateCaseDraftDto) {
    return this.generation.updateDraft(draftId, input.package as never);
  }

  @Post("case-drafts/:draftId/validate")
  @ApiOperation({ summary: "Run schema and deterministic logic validation" })
  validate(@Param("draftId") draftId: string) {
    return this.generation.validateDraft(draftId);
  }

  @Post("case-drafts/:draftId/repair")
  @ApiOperation({ summary: "Apply a targeted deterministic repair pass" })
  repair(@Param("draftId") draftId: string) {
    return this.generation.repairDraft(draftId);
  }

  @Post("case-drafts/:draftId/publish")
  @ApiOperation({ summary: "Publish an immutable validated case version" })
  publish(@Param("draftId") draftId: string) {
    return this.generation.publish(draftId);
  }
}

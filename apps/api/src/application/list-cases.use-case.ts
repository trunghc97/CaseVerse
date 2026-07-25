import { Injectable } from "@nestjs/common";
import { CaseRepository } from "../infrastructure/case.repository";
@Injectable()
export class ListCasesUseCase { constructor(private readonly cases:CaseRepository){} execute(){return this.cases.findPublished();} }

import { Controller, Get, NotFoundException, Param } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { ListCasesUseCase } from "../application/list-cases.use-case";
import { CaseRepository } from "../infrastructure/case.repository";
@ApiTags("cases") @Controller("cases")
export class CasesController {
  constructor(private readonly listCases:ListCasesUseCase, private readonly cases:CaseRepository){}
  @Get() @ApiOperation({summary:"List published Case Package v2 definitions"}) list(){return this.listCases.execute();}
  @Get(":id") @ApiOperation({summary:"Load a published case by id"})
  async detail(@Param("id") id:string){
    const item=await this.cases.findById(id);
    if(!item) throw new NotFoundException(`Case ${id} was not found.`);
    return item;
  }
}

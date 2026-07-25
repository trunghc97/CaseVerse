import { Controller, Get, Param } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { ListCasesUseCase } from "../application/list-cases.use-case";
@ApiTags("cases") @Controller("cases")
export class CasesController { constructor(private readonly listCases:ListCasesUseCase){} @Get() @ApiOperation({summary:"List published cases"}) list(){return this.listCases.execute();} @Get(":id") async detail(@Param("id") id:string){const cases=await this.listCases.execute();return cases.find(item=>item.id===id)??null;} }

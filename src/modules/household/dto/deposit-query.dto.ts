import { IsDateString, IsEnum, IsOptional } from "class-validator";
import { PaginationQueryDto } from "src/common/dto/pagination-query.dto";
import { DepositType } from "../entities/household-deposit.entity";

export class DepositQueryDto extends PaginationQueryDto {
    @IsOptional()
    @IsEnum(DepositType)
    type?: DepositType;

    @IsOptional()
    @IsDateString()
    from?: string;

    @IsOptional()
    @IsDateString()
    to?: string;
}

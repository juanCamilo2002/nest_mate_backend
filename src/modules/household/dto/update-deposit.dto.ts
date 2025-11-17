import { IsEnum, IsNumber, IsOptional, IsPositive, IsString } from "class-validator";
import { DepositType } from "../entities/household-deposit.entity";

export class UpdateDepositDto {
    @IsOptional()
    @IsNumber()
    @IsPositive()
    amount?: number;

    @IsOptional()
    @IsEnum(DepositType)
    type?: DepositType;

    @IsOptional()
    @IsString()
    note?: string;
}
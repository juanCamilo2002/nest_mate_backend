import { IsEnum, IsNumber, IsOptional, IsPositive, IsString } from "class-validator";
import { DepositType } from "../entities/household-deposit.entity";

export class CreateDepositDto {
    @IsNumber()
    @IsPositive()
    amount: number;

    @IsEnum(DepositType)
    type: DepositType

    @IsOptional()
    @IsString()
    note?: string;
}
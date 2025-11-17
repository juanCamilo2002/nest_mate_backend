import { IsOptional, IsString } from "class-validator";

export class CreateHouseholdDto {
    @IsString()
    name: string;

    @IsOptional()
    @IsString()
    description?: string;
}
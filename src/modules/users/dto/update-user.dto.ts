import { IsBoolean, IsDateString, IsEmail, IsEnum, IsOptional, IsString, MinLength } from "class-validator";
import { UserRole } from "../entities/user.entity";

export class UpdateUserDto {
    @IsOptional()
    @IsString()
    name?: string;

    @IsOptional()
    @IsEmail()
    email?: string;

    @IsOptional()
    @IsString()
    @MinLength(6)
    password?: string;

    @IsOptional()
    @IsEnum(UserRole)
    role?: UserRole;

    @IsOptional()
    currentHashedRt?: string | null;

    @IsOptional()
    @IsString()
    resetPasswordToken?: string | null;

    @IsOptional()
    @IsDateString()
    resetPasswordExpires?: Date | null;

    @IsOptional()
    @IsString()
    activattionToken?: string | null;

    @IsOptional()
    @IsBoolean()
    isActive?: boolean | null;
}
import { applyDecorators } from "@nestjs/common";
import { Roles } from "./roles.decorator";
import { UserRole } from "src/modules/users/entities/user.entity";

/**
 * Shorcut for @Roles(UserRole.ADMIN)
 */
export function IsAdmin() {
    return applyDecorators(Roles(UserRole.ADMIN))
}
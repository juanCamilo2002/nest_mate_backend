import { applyDecorators } from "@nestjs/common";
import { UserRole } from "src/modules/users/entities/user.entity";
import { Roles } from "./roles.decorator";

/**
 * Shortcut for using multiple roles with a clear name.
 * Example: @RolesAllowed(UserRole.LEADER, UserRole.ADMIN)
 */
export function RolesAllowed(...roles: UserRole[]) {
    return applyDecorators(Roles(...roles))
}
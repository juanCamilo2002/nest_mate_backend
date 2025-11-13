import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Observable } from "rxjs";
import { UserRole } from "src/modules/users/entities/user.entity";
import { ROLES_KEY } from "../decorators/roles/roles.decorator";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) { }

  private roleHierarchy = {
    [UserRole.USER]: 1,
    [UserRole.LEADER]: 2,
    [UserRole.ADMIN]: 3
  };

  canActivate(context: ExecutionContext): boolean | Promise<boolean> | Observable<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass()
    ]);

    // si no se define roles, se permite el acceso
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const { user } = context.switchToHttp().getRequest();
    if (!user) return false;
    console.log(`[RolesGuard] User ${user.email} (${user.role}) → accessing ${context.getHandler().name}`);


    const userRolLevel = this.roleHierarchy[user.role];
    const requiredLevel = Math.max(...requiredRoles.map(r => this.roleHierarchy[r]));

    return userRolLevel >= requiredLevel;
  }
}
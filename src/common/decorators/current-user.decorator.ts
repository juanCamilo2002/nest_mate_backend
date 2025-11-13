import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { JwtUser } from "../interfaces/current-user.interface";

export const CurrentUser = createParamDecorator(
    (data: keyof JwtUser, context: ExecutionContext) => {
        const request = context.switchToHttp().getRequest();
        const user = request.user as JwtUser;

        // si se pide una propiedad especifica (ej: 'role'), devolver solo esa
        return data ? user?.[data] : user;
    }
);
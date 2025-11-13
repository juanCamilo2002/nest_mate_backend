import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { Observable, tap } from "rxjs";
import { JwtUser } from "../interfaces/current-user.interface";

@Injectable()
export class AuditInterceptor implements NestInterceptor {
    intercept(context: ExecutionContext, next: CallHandler<any>): Observable<any> | Promise<Observable<any>> {
        const request = context.switchToHttp().getRequest();
        const user: JwtUser = request.user;
        const method = request.method;
        const url = request.originalUrl || request.url;
        const timestamp = new Date().toISOString()

        const userEmail = user?.email || 'anonymous';
        const userRole = user?.role || 'public';

        console.log(
            `[${timestamp}] [${method}] ${url} by ${userEmail} (role: ${userRole})`,
        );

        return next.handle().pipe(
            tap(() => {

            })
        )
    }
}
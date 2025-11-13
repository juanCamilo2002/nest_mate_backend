import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { Request } from "express";
import { Strategy } from "passport-jwt";

function extractRtFromCookie(req: Request): string | null {
  return req?.cookies?.rt ?? null;
}

@Injectable()
export class RefreshJwtStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(private readonly config: ConfigService) {
    super({
      jwtFromRequest: extractRtFromCookie,
      secretOrKey: config.get<string>('JWT_REFRESH_SECRET')!,
      passReqToCallback: true,
    })
  }

  async validate(req: Request, payload: any) {
    const rt = extractRtFromCookie(req);
    if (!rt) throw new UnauthorizedException('Missing refresh token');
    return { userId: payload.sub, email: payload.email, role: payload.role, rt };
  }
}
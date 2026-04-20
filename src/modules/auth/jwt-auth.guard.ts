import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import jwt from "jsonwebtoken";
import { env } from "../../common/config/env.js";
import type { JwtPayload } from "../../types.js";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined>; auth?: JwtPayload }>();
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!token) {
      throw new UnauthorizedException("Missing token");
    }
    try {
      req.auth = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
      return true;
    } catch {
      throw new UnauthorizedException("Invalid token");
    }
  }
}

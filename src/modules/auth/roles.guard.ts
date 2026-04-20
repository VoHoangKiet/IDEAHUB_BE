import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY } from "./roles.decorator.js";
import type { JwtPayload, RoleCode } from "../../types.js";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<RoleCode[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const req = context.switchToHttp().getRequest<{ auth?: JwtPayload }>();
    const roles = req.auth?.roles ?? [];
    const allowed = roles.some((role) => requiredRoles.includes(role));
    if (!allowed) {
      throw new ForbiddenException("Forbidden");
    }
    return true;
  }
}

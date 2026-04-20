import { Module } from "@nestjs/common";
import { AdminController } from "./admin.controller.js";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";

@Module({
  controllers: [AdminController],
  providers: [JwtAuthGuard, RolesGuard]
})
export class AdminModule {}

import { Module } from "@nestjs/common";
import { AdminController } from "../nest/admin.controller.js";
import { JwtAuthGuard } from "../nest/jwt-auth.guard.js";
import { RolesGuard } from "../nest/roles.guard.js";

@Module({
  controllers: [AdminController],
  providers: [JwtAuthGuard, RolesGuard]
})
export class AdminModule {}

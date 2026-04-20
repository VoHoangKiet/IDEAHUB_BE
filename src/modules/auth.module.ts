import { Module } from "@nestjs/common";
import { AuthController } from "../nest/auth.controller.js";
import { AuthService } from "../nest/auth.service.js";

@Module({
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService]
})
export class AuthModule {}

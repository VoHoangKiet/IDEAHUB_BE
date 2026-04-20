import { Body, ConflictException, Controller, Post } from "@nestjs/common";
import { IsEmail, IsString, MinLength } from "class-validator";
import { AuthService } from "./auth.service.js";

class SeedOwnerDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;
}

class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;
}

@Controller("api/auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("seed-owner")
  async seedOwner(@Body() body: SeedOwnerDto) {
    try {
      return await this.authService.seedOwner(body.email, body.password);
    } catch (error) {
      if (error instanceof Error && error.message === "User already exists") {
        throw new ConflictException(error.message);
      }
      throw error;
    }
  }

  @Post("login")
  login(@Body() body: LoginDto) {
    return this.authService.login(body.email, body.password);
  }
}

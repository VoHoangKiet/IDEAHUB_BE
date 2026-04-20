import { Global, Module } from "@nestjs/common";
import { DatabaseService } from "../nest/database.service.js";

@Global()
@Module({
  providers: [DatabaseService],
  exports: [DatabaseService]
})
export class DatabaseModule {}

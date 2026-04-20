import { Module } from "@nestjs/common";
import { IngestController } from "../nest/ingest.controller.js";

@Module({
  controllers: [IngestController]
})
export class IngestModule {}

import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { MongooseHealthIndicator } from '@nestjs/terminus';

interface HealthStatus {
  status: 'ok';
  db: 'connected';
}

@Controller('health')
export class HealthController {
  constructor(private readonly mongoose: MongooseHealthIndicator) {}

  @Get()
  async check(): Promise<HealthStatus> {
    const result = await this.mongoose.pingCheck('mongodb', { timeout: 1500 });
    if (result.mongodb.status !== 'up') {
      throw new ServiceUnavailableException('MongoDB is unreachable.');
    }
    return { status: 'ok', db: 'connected' };
  }
}

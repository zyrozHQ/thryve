import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { MongooseHealthIndicator } from '@nestjs/terminus';
import { Public } from '../../core/auth/public.decorator';

interface HealthStatus {
  status: 'ok';
  db: 'connected';
}

// Open without the API key, so an uptime monitor can reach it.
@Public()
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

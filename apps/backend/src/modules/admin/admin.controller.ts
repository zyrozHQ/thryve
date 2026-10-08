import { Controller, Get, UseGuards } from '@nestjs/common';
import { AdminKeyGuard } from '../../core/auth/admin-key.guard';

interface AdminPing {
  status: 'ok';
}

// Story 13-01 — the local admin web app's API. Every route needs X-Admin-Key.
@UseGuards(AdminKeyGuard)
@Controller('admin')
export class AdminController {
  /** The admin's login page calls this to check the key it was given. */
  @Get('ping')
  ping(): AdminPing {
    return { status: 'ok' };
  }
}

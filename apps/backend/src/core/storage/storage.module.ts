import { Global, Module } from '@nestjs/common';
import { ObjectStorageService } from './object-storage.service';
import { R2ObjectStorageService } from './r2-object-storage.service';

// Global so any feature module can inject `ObjectStorageService` without
// re-importing this module — see `docs/standards/backend.md`'s Database
// section for the precedent (`DatabaseModule` does the same).
@Global()
@Module({
  providers: [{ provide: ObjectStorageService, useClass: R2ObjectStorageService }],
  exports: [ObjectStorageService],
})
export class StorageModule {}

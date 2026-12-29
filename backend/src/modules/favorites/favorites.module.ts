import { Module } from '@nestjs/common';
import { FavoritesController } from './presentation/favorites.controller';
import { FavoritesService } from './application/favorites.service';
import {
  FAVORITES_REPOSITORY_PORT,
  PROPERTY_LOOKUP_PORT,
} from './domain/entities/index';
import {
  PrismaFavoritesRepository,
  PrismaPropertyLookupAdapter,
} from './infrastructure/repositories/index';

@Module({
  controllers: [FavoritesController],
  providers: [
    FavoritesService,
    {
      provide: FAVORITES_REPOSITORY_PORT,
      useClass: PrismaFavoritesRepository,
    },
    {
      provide: PROPERTY_LOOKUP_PORT,
      useClass: PrismaPropertyLookupAdapter,
    },
  ],
  exports: [FavoritesService],
})
export class FavoritesModule {}

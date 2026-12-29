import { Module } from '@nestjs/common';
import { FavoritesController } from './presentation/favorites.controller';
import { FavoritesService } from './application/favorites.service';

@Module({
  controllers: [FavoritesController],
  providers: [FavoritesService],
  exports: [FavoritesService],
})
export class FavoritesModule {}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertRule, Notification } from '../../database/entities';
import { AssetsModule } from '../assets/assets.module';
import { AuthModule } from '../auth/auth.module';
import { PricesModule } from '../prices/prices.module';
import { AlertsController } from './alerts.controller';
import { AlertsService } from './alerts.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

@Module({
  imports: [TypeOrmModule.forFeature([AlertRule, Notification]), AssetsModule, AuthModule, PricesModule],
  controllers: [AlertsController, NotificationsController],
  providers: [AlertsService, NotificationsService],
})
export class NotificationsModule {}

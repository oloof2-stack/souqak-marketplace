import { assertLocalEnvironment } from './common/local-environment';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AdminModule } from './admin/admin.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { CategoriesModule } from './categories/categories.module';
import { CouponsModule } from './coupons/coupons.module';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { NotificationsModule } from './notifications/notifications.module';
import { OrdersModule } from './orders/orders.module';
import { PaymentsModule } from './payments/payments.module';
import { ProductsModule } from './products/products.module';
import { ProfilesModule } from './profiles/profiles.module';
import { RewardsModule } from './rewards/rewards.module';
import { SellersModule } from './sellers/sellers.module';
import { WalletModule } from './wallet/wallet.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: process.env.NODE_ENV === 'test' ? '.env.test' : '.env',
      validate: (config) => {
        if (process.env.NODE_ENV === 'test') assertLocalEnvironment(config);
        return config;
      },
    }),
    DatabaseModule,
    AuthModule,
    HealthModule,
    ProfilesModule,
    CategoriesModule,
    SellersModule,
    ProductsModule,
    CouponsModule,
    NotificationsModule,
    WalletModule,
    RewardsModule,
    OrdersModule,
    PaymentsModule,
    AdminModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

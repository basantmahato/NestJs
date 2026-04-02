import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
//
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { User, UserSchema } from '../db/schema/users.schema';
//
import { JwtStrategy } from './jwt.strategy';
import { JwtModule } from '@nestjs/jwt';
//
@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'defaultSecret',
      signOptions: { expiresIn: '7d' },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService],
})
export class AuthModule {}

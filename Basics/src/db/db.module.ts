import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from './schema/users.schema';
import { DbService } from './db.service';
import { DbController } from './db.controller';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
  ],
  controllers: [DbController],
  providers: [DbService],
  exports: [DbService],
})
export class DbModule {}
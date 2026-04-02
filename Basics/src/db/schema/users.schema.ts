import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

@Schema({ collection: 'users' })
export class User {
  @Prop({ unique: true }) name: string;
  @Prop({ unique: true }) email: string;
  @Prop() password: string;
}

export const UserSchema = SchemaFactory.createForClass(User);



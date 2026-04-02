import { Injectable, ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../db/schema/users.schema';
import { CreateAuthDto } from './dto/create-auth.dto';
import { UpdateAuthDto } from './dto/update-auth.dto';
import { LoginAuthDto } from './dto/login-auth.dto';
`                                       `
@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private jwtService: JwtService,
  ) {}

  async create(createAuthDto: CreateAuthDto) {
    const existingUser = await this.userModel.findOne({ email: createAuthDto.email }).exec();
    if (existingUser) {
      throw new ConflictException('Email already exists');
    }
    const createdUser = new this.userModel(createAuthDto);
    return createdUser.save();
  }

  async login(loginAuthDto: LoginAuthDto) {
    const user = await this.userModel.findOne({ email: loginAuthDto.email }).exec();
    if (!user || user.password !== loginAuthDto.password) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const payload = { sub: user._id, email: user.email };
    return {
      access_token: this.jwtService.sign(payload),
      user: { id: user._id, name: user.name, email: user.email },
    };
  }

  async findAll() {
    return this.userModel.find().exec();
  }

  async findOne(id: number) {
    return this.userModel.findById(id).exec();
  }

  async update(id: number, updateAuthDto: UpdateAuthDto) {
    return this.userModel.findByIdAndUpdate(id, updateAuthDto, { new: true }).exec();
  }

  async remove(id: number) {
    return this.userModel.findByIdAndDelete(id).exec();
  }
}

import { Injectable } from '@nestjs/common';

@Injectable()
export class DbService {
  findAll() {
    return 'This action returns all data';
  }
}

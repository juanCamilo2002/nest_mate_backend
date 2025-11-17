import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from './dto/create-user.dto';
import { User } from './entities/user.entity';
import { UpdateUserDto } from './dto/update-user.dto';
import { PaginationQueryDto } from 'src/common/dto/pagination-query.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
  ) { }

  private async hashPassword(password: string) {
    return await bcrypt.hash(password, 10);
  }

  async findByEmail(email: string): Promise<User | null> {
    return await this.usersRepo.findOne({ where: { email } });
  }

  async create(dto: CreateUserDto): Promise<User> {
    const exists = await this.findByEmail(dto.email);
    if (exists) throw new ConflictException('Email already registered')

    const hashedPassword = await this.hashPassword(dto.password)
    const user = this.usersRepo.create({ ...dto, password: hashedPassword });
    return this.usersRepo.save(user);
  }

  async update(id: string, data: UpdateUserDto): Promise<User> {
    const user = await this.findById(id);
    if (!user) throw new NotFoundException('user not found');

    if (data.password) {
      data.password = await this.hashPassword(data.password);
    }

    Object.assign(user, data);

    return this.usersRepo.save(user);
  }

  async findById(id: string): Promise<User | null> {
    return await this.usersRepo.findOne({ where: { id } });
  }

  async findAll(pagination: PaginationQueryDto) {
    const { page, limit, search } = pagination;
    const skip = (page - 1) * limit;

    const query = this.usersRepo.createQueryBuilder('user')
      .orderBy('user.createdAt', 'DESC')
      .skip(skip)
      .take(limit);

    // si hay búsqueda, la aplicamos en name o email
    if (search) {
      query.where('user.name ILIKE :search OR user.email ILIKE :search', {
        search: `%${search}`
      });
    }

    const [data, total] = await query.getManyAndCount();
    const lastPage = Math.ceil(total / limit);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        lastPage,
        hasNextPage: page < lastPage,
        hasPrevPage: page > 1,
      },
      links: {
        next: page < lastPage ? `/users/page=${page + 1}&limit=${limit}` + (search ? `&search=${search}`: '') : null,
        prev: page > 1 ? `/users?page=${page - 1}&limit=${limit}` + (search ? `&search=${search}` : '') : null,
      }
    }
  }

  async remove(id: string): Promise<void> {
    const user = await this.findById(id);
    if (!user) throw new NotFoundException('user not found')
    await this.usersRepo.remove(user);
  }

  async findByActivattionToken(token: string): Promise<User | null> {
    return await this.usersRepo.findOne({ where: { activattionToken: token } });
  }
}

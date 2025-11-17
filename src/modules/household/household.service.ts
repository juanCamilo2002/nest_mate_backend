import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Household } from './entities/household.entity';
import { HouseholdMember, HouseholdRole } from './entities/household-member.entity';
import { CreateHouseholdDto } from './dto/create-household.dto';
import { JwtUser } from 'src/common/interfaces/current-user.interface';
import { UsersService } from '../users/users.service';
import { AddMemberDto } from './dto/add-member.dto';
import { HouseholdDeposit } from './entities/household-deposit.entity';
import { CreateDepositDto } from './dto/create-deposit.dto';
import { DepositQueryDto } from './dto/deposit-query.dto';
import { UpdateDepositDto } from './dto/update-deposit.dto';

@Injectable()
export class HouseholdService {
  constructor(
    @InjectRepository(Household)
    private readonly householdRepo: Repository<Household>,

    @InjectRepository(HouseholdMember)
    private readonly householdMemberRepo: Repository<HouseholdMember>,

    @InjectRepository(HouseholdDeposit)
    private readonly householdDepositRepo: Repository<HouseholdDeposit>,

    private readonly usersService: UsersService,
  ) { }

  /**
   * 
   * Verify that a household exists by its ID.
   * @param id 
   * @returns 
   */
  private async assertHouseholdExists(id: string): Promise<Household> {
    const household = await this.householdRepo.findOne({ where: { id } });
    if (!household) throw new NotFoundException('Household not found');
    return household;
  }

  /**
   * 
   * Verify that a user is a member of a household.
   * @param householdId 
   * @param userId 
   * @returns 
   */
  private async assertMember(householdId: string, userId: string): Promise<HouseholdMember> {
    const member = await this.householdMemberRepo.findOne({
      where: { household: { id: householdId }, user: { id: userId } }
    });
    if (!member) throw new ForbiddenException('You do not belong to this household');
    return member;
  }

  /**
   * 
   * Verify that a household member is a leader.
   * @param member 
   */
  private assertLeader(member: HouseholdMember): void {
    if (member.role !== HouseholdRole.LEADER) {
      throw new ForbiddenException('Only leaders can perform this action');
    }
  }

  /**
   * Create a new household and assign the creating user as its leader.
   * @param dto Data transfer object containing household details.
   * @param currentUser The user creating the household.
   * @returns The newly created household.
  */
  async create(dto: CreateHouseholdDto, currentUser: JwtUser): Promise<Household> {
    const user = await this.usersService.findById(currentUser.userId)
    if (!user) throw new NotFoundException('User not found');

    const household = this.householdRepo.create({
      name: dto.name,
      description: dto.description,
      owner: user,
    });

    const saved = await this.householdRepo.save(household);

    // Add the create as the leader of the household
    const member = this.householdMemberRepo.create({
      user,
      household: saved,
      role: HouseholdRole.LEADER,
    });

    await this.householdMemberRepo.save(member);

    return saved;
  }

  /**
   * 
   * Find all households that a user is a member of.
   * @param userId 
   * @returns 
   */
  async findMyHouseholds(userId: string) {
    return this.householdMemberRepo.find({
      where: { user: { id: userId } },
      relations: ['household'],
    });
  }

  /**
   * 
   * Find a household by its ID, ensuring the requesting user is a member.
   * @param id  
   * @param userId 
   * @returns 
   */
  async findById(id: string, userId: string): Promise<Household> {
    const household = await this.householdRepo.findOne({
      where: { id },
      relations: ['owner'],
    });

    if (!household) throw new NotFoundException('Household not found');

    // validate user is member of household
    await this.assertMember(id, userId);

    return household;
  }

  /**
   * 
   * Add a new member to a household by email.
   * @param householdId 
   * @param dto 
   * @param currentUser 
   * @returns 
   */
  async addMember(householdId: string, dto: AddMemberDto, currentUser: JwtUser) {

    const household = await this.assertHouseholdExists(householdId);
    const requester = await this.assertMember(householdId, currentUser.userId);
    this.assertLeader(requester);

    // find user to add by email
    const userToAdd = await this.usersService.findByEmail(dto.email);
    if (!userToAdd) throw new NotFoundException('User to add not found');

    // verify if user is already member
    const exists = await this.householdMemberRepo.findOne({
      where: {
        household: { id: householdId },
        user: { id: userToAdd.id }
      }
    });

    if (exists) throw new ForbiddenException('User is already a member of this household');

    // create household member
    const newMember = this.householdMemberRepo.create({
      user: userToAdd,
      household,
      role: HouseholdRole.MEMBER,
    });

    return this.householdMemberRepo.save(newMember);


  }

  async listMembers(householdId: string, currentUser: JwtUser) {
    // verify household exists and user is member
    await this.findById(householdId, currentUser.userId);

    // list members
    return this.householdMemberRepo.find({
      where: { household: { id: householdId } },
      relations: ['user'],
    });
  }

  /**
   * 
   * Create a deposit (income or expense) for a household.
   * @param householdId 
   * @param dto 
   * @param currentUser 
   * @returns 
   */
  async createDeposit(householdId: string, dto: CreateDepositDto, currentUser: JwtUser) {
    // verify househol exists
    const household = await this.assertHouseholdExists(householdId);

    // verify user is member of household
    await this.assertMember(householdId, currentUser.userId);

    // find user creating the deposit
    const user = await this.usersService.findById(currentUser.userId);
    if (!user) throw new NotFoundException('User not found');

    // create deposit
    const deposit = this.householdDepositRepo.create({
      amount: dto.amount,
      type: dto.type,
      note: dto.note,
      user,
      household,
    });

    return await this.householdDepositRepo.save(deposit);
  }

  /**
   * 
   * Get the total fund (balance) of a household.
   * @param householdId 
   * @param currentUser 
   * @returns 
   */
  async getFund(householdId: string, currentUser: JwtUser) {
    await this.assertHouseholdExists(householdId);
    await this.assertMember(householdId, currentUser.userId);

    const deposits = await this.householdDepositRepo.find({
      where: { household: { id: householdId } }
    });

    let totalIncome = 0;
    let totalExpense = 0;

    for (const deposit of deposits) {
      if (deposit.type === 'income') {
        totalIncome += Number(deposit.amount);
      } else {
        totalExpense += Number(deposit.amount);
      }
    }

    const balance = totalIncome - totalExpense;

    return {
      householdId,
      totalIncome,
      totalExpense,
      balance,
    }
  }

  /**
   * 
   * Get all deposits for a household.
   * @param householdId 
   * @param currentUser 
   * @returns 
   */
  async getDeposits(householdId: string, currentUser: JwtUser, query: DepositQueryDto) {
    const { page, limit, type, from, to } = query;

    await this.assertHouseholdExists(householdId);
    await this.assertMember(householdId, currentUser.userId);

    const qb = this.householdDepositRepo
      .createQueryBuilder('deposit')
      .leftJoinAndSelect('deposit.user', 'user')
      .where('deposit.householdId = :householdId', { householdId })
      .orderBy('deposit.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (type) qb.andWhere('deposit.type = :type', { type });
    if (from) qb.andWhere('deposit.createdAt >= :from', { from });
    if (to) qb.andWhere('deposit.createdAt <= :to', { to });


    const [data, total] = await qb.getManyAndCount();
    const lastPage = Math.ceil(total / limit);

    const qs: string[] = [];
    if (limit) qs.push(`limit?=${limit}`)
    if (type) qs.push(`type=${type}`);
    if (from) qs.push(`from=${from}`);
    if (to) qs.push(`to=${to}`);

    const baseQuery = qs.join('&');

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
        next: page < lastPage ? `/household/${householdId}/deposits/page=${page + 1}&${baseQuery}` : null,
        prev: page > 1 ? `/household/${householdId}/deposits?page=${page - 1}&${baseQuery}` : null,
      }
    }
  }

  /**
   * 
   * Get a summary of household finances.
   * @param householdId 
   * @param currentUser 
   * @returns 
   */
  async getSummary(householdId: string, currentUser: JwtUser) {
    await this.assertHouseholdExists(householdId);
    await this.assertMember(householdId, currentUser.userId);

    const deposits = await this.householdDepositRepo.find({
      where: { household: { id: householdId } },
      relations: ['user'],
      order: { createdAt: 'DESC' }
    });

    if (deposits.length === 0) {
      return {
        householdId,
        totalIncome: 0,
        totalExpense: 0,
        balance: 0,
        depositCount: 0,
        lastDeposit: null,
        last5Deposits: [],
        topContributor: null,
      }
    }

    let totalIncome = 0;
    let totalExpense = 0;

    const contributionsMap: Record<string, number> = {};

    for (const dep of deposits) {
      const amount = Number(dep.amount);

      if (dep.type === 'income') totalIncome += amount;
      else totalExpense += amount;

      if (!contributionsMap[dep.user.id]) {
        contributionsMap[dep.user.id] = 0;
      }

      contributionsMap[dep.user.id] += amount;
    }

    const balance = totalIncome - totalExpense;

    const topUserId = Object.keys(contributionsMap).reduce((a, b) =>
      contributionsMap[a] > contributionsMap[b] ? a : b
    );

    const topContributor = {
      userId: topUserId,
      amount: contributionsMap[topUserId],
      user: deposits.find(d => d.user.id === topUserId)?.user,
    };

    return {
      householdId,
      totalIncome,
      totalExpense,
      balance,
      depositCount: deposits.length,
      lastDeposit: deposits[0],
      last5Deposits: deposits.slice(0, 5),
      topContributor,
    }
  }

  /**
   * 
   * Update a deposit's details.
   * @param householdId 
   * @param depositId 
   * @param dto 
   * @param currentUser 
   * @returns 
   */
  async updateDeposit(householdId: string, depositId: string, dto: UpdateDepositDto, currentUser: JwtUser) {
    await this.assertHouseholdExists(householdId);

    const member = await this.assertMember(householdId, currentUser.userId);

    const deposit = await this.householdDepositRepo.findOne({
      where: { id: depositId },
      relations: ['household', 'user'],
    });

    if (!deposit) throw new NotFoundException('Deposit not found');

    if (deposit.household.id !== householdId) {
      throw new ForbiddenException('Deposit does not belong to this household');
    }

    const isLeader = member.role === HouseholdRole.LEADER;
    const isOwner = deposit.user.id === currentUser.userId;

    if (!isLeader && !isOwner) {
      throw new ForbiddenException('Only the leader or the user who created the deposit can edit it')
    }

    if (dto.amount !== undefined) deposit.amount = dto.amount;
    if (dto.type !== undefined) deposit.type = dto.type;
    if (dto.note !== undefined) deposit.note = dto.note;

    return this.householdDepositRepo.save(deposit);
  }

  async deleteDeposit(householdId: string, depositId: string, currentUser: JwtUser) {
    await this.assertHouseholdExists(householdId);

    const member = await this.assertMember(householdId, currentUser.userId);

    const deposit = await this.householdDepositRepo.findOne({
      where: { id: depositId },
      relations: ['household', 'user'],
    });

    if (!deposit) throw new NotFoundException('Deposit not found');

    if (deposit.household.id !== householdId) {
      throw new ForbiddenException('Deposit does not belong to this household');
    }

    const isLeader = member.role === HouseholdRole.LEADER;
    const isOwner = deposit.user.id === currentUser.userId;

    if (!isLeader && !isOwner) {
      throw new ForbiddenException('Only the leader or the user who created the deposit can delete it');
    }

    await this.householdDepositRepo.remove(deposit);

    return { message: 'Deposit deleted successfully' };
  }
}

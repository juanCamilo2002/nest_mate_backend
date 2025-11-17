import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { HouseholdService } from './household.service';
import { CreateHouseholdDto } from './dto/create-household.dto';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { JwtUser } from 'src/common/interfaces/current-user.interface';
import { AddMemberDto } from './dto/add-member.dto';
import { CreateDepositDto } from './dto/create-deposit.dto';
import { DepositQueryDto } from './dto/deposit-query.dto';
import { UpdateDepositDto } from './dto/update-deposit.dto';

@Controller('household')
export class HouseholdController {
  constructor(private readonly householdService: HouseholdService) { }

  @Post()
  create(@Body() dto: CreateHouseholdDto, @CurrentUser() user: JwtUser) {
    return this.householdService.create(dto, user)
  }

  @Get('my')
  findMy(@CurrentUser('userId') userId: string) {
    return this.householdService.findMyHouseholds(userId)
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser('userId') userId: string) {
    return this.householdService.findById(id, userId);
  }

  @Post(':id/member')
  addMember(@Param('id') householdId: string, @Body() dto: AddMemberDto, @CurrentUser() user: JwtUser) {
    return this.householdService.addMember(householdId, dto, user)
  }

  @Get(':id/members')
  listMembers(@Param('id') householdId: string, @CurrentUser() user: JwtUser) {
    return this.householdService.listMembers(householdId, user);
  }

  @Post(':id/deposits')
  createDeposit(
    @Param('id') householdId: string,
    @Body() dto: CreateDepositDto,
    @CurrentUser() user: JwtUser
  ) {
    return this.householdService.createDeposit(householdId, dto, user);
  }

  @Get(':id/fund')
  getFund(@Param('id') householdId: string, @CurrentUser() user: JwtUser) {
    return this.householdService.getFund(householdId, user);
  }

  @Get(':id/deposits')
  getDeposits(@Param('id') householdId: string, @CurrentUser() user: JwtUser, @Query() query: DepositQueryDto) {
    return this.householdService.getDeposits(householdId, user, query)
  }

  @Get(':id/summary')
  getSummary(@Param('id') householdId: string, @CurrentUser() user: JwtUser) {
    return this.householdService.getSummary(householdId, user);
  }

  @Patch(':id/deposits/:depositId')
  updateDeposit(
    @Param('id') householdId: string,
    @Param('depositId') depositId: string,
    @Body() dto: UpdateDepositDto,
    @CurrentUser() user: JwtUser
  ) {
    return this.householdService.updateDeposit(householdId, depositId, dto, user);
  }

  @Delete(':id/deposits/:depositId')
  deleteDeposit(
    @Param('id') householdId: string,
    @Param('depositId') depositId: string,
    @CurrentUser() user: JwtUser
  ){
    return this.householdService.deleteDeposit(householdId, depositId, user);
  }
}

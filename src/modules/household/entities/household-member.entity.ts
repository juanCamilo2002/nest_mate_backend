import { User } from "src/modules/users/entities/user.entity";
import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Household } from "./household.entity";

export enum HouseholdRole {
  MEMBER = 'member',
  LEADER = 'leader',
}

@Entity()
export class HouseholdMember {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { eager: true })
  user: User;

  @ManyToOne(() => Household, household => household.members)
  household: Household;

  @Column({
    type: 'enum',
    enum: HouseholdRole,
    default: HouseholdRole.MEMBER,
  })
  role: HouseholdRole;

  @CreateDateColumn()
  joinedAt: Date;
}
import { User } from "src/modules/users/entities/user.entity";
import { Column, CreateDateColumn, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { HouseholdMember } from "./household-member.entity";
import { HouseholdDeposit } from "./household-deposit.entity";

@Entity()
export class Household {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @ManyToOne(() => User, { eager: true })
  owner: User;

  @OneToMany(() => HouseholdMember, member => member.household)
  members: HouseholdMember[];

  @OneToMany(() => HouseholdDeposit, deposit => deposit.household)
  deposits: HouseholdDeposit[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

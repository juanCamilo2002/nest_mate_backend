import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Household } from "./household.entity";
import { User } from "src/modules/users/entities/user.entity";

export enum DepositType {
    INCOME = 'income',
    EXPENSE = 'expense',
}

@Entity()
export class HouseholdDeposit {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column('decimal', { precision: 10, scale: 2 })
    amount: number;

    @Column({ type: 'enum', enum: DepositType })
    type: DepositType;

    @Column({ nullable: true })
    note: string;

    @ManyToOne(() => User, { eager: true })
    user: User;

    @ManyToOne(() => Household, household => household.deposits)
    household: Household;

    @CreateDateColumn()
    createdAt: Date;
}
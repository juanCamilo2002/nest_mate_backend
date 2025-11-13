import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { Exclude } from "class-transformer";

export enum UserRole {
    USER = 'user',
    LEADER = 'leader',
    ADMIN = 'admin'
}

@Entity()
export class User {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ unique: true })
    email: string;

    @Exclude()
    @Column()
    password: string;

    @Column()
    name: string;

    @Column({ type: 'enum', enum: UserRole, default: UserRole.USER })
    role: string;

    @Exclude()
    @Column({ type: 'text', nullable: true })
    currentHashedRt: string | null;

    @Column({ default: false })
    isActive: boolean;

    @Exclude()
    @Column({ type: 'text', nullable: true })
    activattionToken: string | null;

    @Exclude()
    @Column({ type: 'text', nullable: true })
    resetPasswordToken: string | null;

    @Exclude()
    @Column({ type: 'timestamptz', nullable: true })
    resetPasswordExpires: Date | null;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
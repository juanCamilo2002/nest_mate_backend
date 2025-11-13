import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from 'src/modules/users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User } from '../users/entities/user.entity';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { MailService } from '../mail/mail.service';


type Tokens = {
  access_token: string;
  refresh_token: string;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly usersServices: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly mailService: MailService
  ) { }

  private async signTokens(user: User) {
    const payload = { sub: user.id, email: user.email, role: user.role };
    const [at, rt] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.config.get<string>('JWT_SECRET') ?? 'default_jwt_secret',
        expiresIn: this.config.get('JWT_EXPIRES') ?? '15m'
      }),
      this.jwtService.signAsync(payload, {
        secret: this.config.get<string>('JWT_REFRESH_SECRET') ?? 'default_jwt_refresh_secret',
        expiresIn: this.config.get('JWT_REFRESH_EXPIRES') ?? '7d'
      })
    ]);

    return { at, rt };
  }

  private async setCurrentRt(userId: string, rt: string) {
    const hash = await bcrypt.hash(rt, 10);
    await this.usersServices.update(userId, { currentHashedRt: hash });
  }

  async register(dto: RegisterDto) {
    const user = await this.usersServices.create(dto);
    await this.sendActivationEmail(user);
    return user;
  }

  async login(dto: LoginDto) {
    const user = await this.usersServices.findByEmail(dto.email);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    if (!user.isActive) {
      throw new UnauthorizedException('Account not activated. Please verify your email')
    }

    const match = await bcrypt.compare(dto.password, user.password);
    if (!match) throw new UnauthorizedException('Invalid credentials');

    const { at, rt } = await this.signTokens(user);
    await this.setCurrentRt(user.id, rt);

    return { access_token: at, refresh_token: rt };
  }

  /**
   * Valida el refresh token contra e hash almacenado y rota el RT
   */
  async refresh(userId: string, presentedRt: string): Promise<Tokens> {
    const user = await this.usersServices.findById(userId);
    if (!user || !user.currentHashedRt) throw new ForbiddenException('Access denied');

    const valid = await bcrypt.compare(presentedRt, user.currentHashedRt);
    if (!valid) throw new ForbiddenException('Access denied');

    const { at, rt } = await this.signTokens(user);
    await this.setCurrentRt(user.id, rt);
    return { access_token: at, refresh_token: rt };
  }

  async logout(userId: string) {
    await this.usersServices.update(userId, { currentHashedRt: null });
    return { message: 'Logged out' };
  }

  async profile(id: string) {
    return await this.usersServices.findById(id);
  }

  async forgotPassword(email: string) {
    const user = await this.usersServices.findByEmail(email);
    if (!user) return { message: 'If that email exists, a reset link was sent' };

    const token = randomBytes(32).toString('hex');
    const hash = await bcrypt.hash(token, 10);

    let resetPasswordExpires = new Date(Date.now() + 1000 * 60 * 15);
    await this.usersServices.update(user.id, { resetPasswordToken: hash, resetPasswordExpires });

    const resetLink = `${this.config.get('FRONTEND_URL')}/reset-password?token=${token}&email=${user.email}`;

    await this.mailService.sendMail(
      user.email,
      'Password Reset Request',
      `<p>Click here to reset your password:</p><a href="${resetLink}">${resetLink}</a>`
    );
    return { message: 'If that email exists, a reset link was sent' };
  }

  async resetPassword(token: string, newPassword: string, email: string) {
    const user = await this.usersServices.findByEmail(email);
    if (!user || !user.resetPasswordToken) throw new UnauthorizedException();

    const isValid = await bcrypt.compare(token, user.resetPasswordToken);
    if (!isValid || user.resetPasswordExpires! < new Date()) {
      throw new UnauthorizedException('token expired or invalid');
    }

    await this.usersServices.update(user.id, {
      password: await bcrypt.hash(newPassword, 10),
      resetPasswordToken: null,
      resetPasswordExpires: null
    });

    return { message: 'Password successfully reset' }
  }

  async sendActivationEmail(user: User) {
    const token = randomBytes(32).toString('hex');
    await this.usersServices.update(user.id, { activattionToken: token });

    const link = `${this.config.get('FRONTEND_URL')}/activate-account?token=${token}`;
    await this.mailService.sendMail(
      user.email,
      'Activate your account',
      `<p>Click to activate your profile:</p><a href="${link}">${link}</a>`
    )
  }

  async activateAccount(token: string) {
    const user = await this.usersServices.findByActivattionToken(token);
    if (!user) throw new UnauthorizedException('Invalid activation token');

    await this.usersServices.update(user.id, { isActive: true, activattionToken: null });

    return { message: 'Account successfully activated' };
  }
}

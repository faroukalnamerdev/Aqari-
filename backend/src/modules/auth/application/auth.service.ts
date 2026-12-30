import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import {
  generateOpaqueToken,
  hashToken,
  parseDurationToMs,
} from '../../../common/utils/token.util';
import { JwtPayload } from '../../../common/types/authenticated-user.interface';
import { AuditLogsService } from '../../audit-logs/application/audit-logs.service';
import {
  mapSafeUser,
  RequestMeta,
  SAFE_USER_SELECT,
  UsersService,
} from '../../users/application/users.service';
import {
  ForgotPasswordDto,
  LoginDto,
  LogoutDto,
  PUBLIC_REGISTRATION_ROLES,
  RefreshTokenDto,
  RegisterDto,
  ResetPasswordDto,
} from './dto/auth.dto';

const BCRYPT_ROUNDS = 12;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  private getAccessSecret(): string {
    return this.configService.get<string>('JWT_ACCESS_SECRET') || 'test-access-secret';
  }

  private getRefreshSecret(): string {
    return this.configService.get<string>('JWT_REFRESH_SECRET') || 'test-refresh-secret';
  }

  private getAccessExpiresIn(): string {
    return this.configService.get<string>('JWT_ACCESS_EXPIRES_IN') || '15m';
  }

  private getRefreshExpiresIn(): string {
    return this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d';
  }

  private async issueTokens(user: {
    id: string;
    email: string;
    role: Role;
  }): Promise<{ accessToken: string; refreshToken: string; expiresIn: string }> {
    const accessExpiresIn = this.getAccessExpiresIn();
    const refreshExpiresIn = this.getRefreshExpiresIn();
    const jti = generateOpaqueToken(16);

    const accessPayload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      type: 'access',
    };

    const refreshPayload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      type: 'refresh',
      jti,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: this.getAccessSecret(),
        expiresIn: accessExpiresIn,
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: this.getRefreshSecret(),
        expiresIn: refreshExpiresIn,
      }),
    ]);

    const refreshTtlMs = parseDurationToMs(refreshExpiresIn, 7 * 24 * 60 * 60 * 1000);
    await this.prisma.refreshToken.create({
      data: {
        user_id: user.id,
        token_hash: hashToken(refreshToken),
        expires_at: new Date(Date.now() + refreshTtlMs),
      },
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: accessExpiresIn,
    };
  }

  async register(dto: RegisterDto, meta?: RequestMeta) {
    if (
      dto.role === Role.ADMIN ||
      dto.role === Role.GUEST ||
      !PUBLIC_REGISTRATION_ROLES.includes(dto.role)
    ) {
      throw new ForbiddenException('Self-registration is not allowed for the requested role');
    }

    const registrationSetting = await this.prisma.systemSetting.findUnique({
      where: { key: 'auth.allowPublicRegistration' },
    });
    if (registrationSetting && registrationSetting.value === false) {
      throw new ForbiddenException('Public registration is currently disabled');
    }

    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    const userRecord = await this.prisma.user.create({
      data: {
        full_name: dto.fullName.trim(),
        email,
        password_hash: passwordHash,
        phone: dto.phone?.trim() || null,
        role: dto.role,
        is_active: true,
      },
      select: SAFE_USER_SELECT,
    });

    const user = mapSafeUser(userRecord);
    const tokens = await this.issueTokens(user);

    await this.auditLogs.record({
      actorId: user.id,
      action: 'AUTH_REGISTER',
      entityType: 'User',
      entityId: user.id,
      metadata: { role: user.role },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return { user, ...tokens };
  }

  async login(dto: LoginDto, meta?: RequestMeta) {
    const userRecord = await this.usersService.findByEmailWithPassword(dto.email);
    if (!userRecord) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordMatches = await bcrypt.compare(dto.password, userRecord.password_hash);
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!userRecord.is_active) {
      throw new ForbiddenException('Your account has been suspended. Please contact support.');
    }

    const safeUser = mapSafeUser(userRecord);
    const tokens = await this.issueTokens(safeUser);

    await this.auditLogs.record({
      actorId: safeUser.id,
      action: 'AUTH_LOGIN',
      entityType: 'User',
      entityId: safeUser.id,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return { user: safeUser, ...tokens };
  }

  async refresh(dto: RefreshTokenDto, meta?: RequestMeta) {
    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(dto.refreshToken, {
        secret: this.getRefreshSecret(),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (!payload?.sub || payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokenHash = hashToken(dto.refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { token_hash: tokenHash },
      include: { user: { select: SAFE_USER_SELECT } },
    });

    if (!stored || stored.revoked_at || stored.expires_at <= new Date()) {
      throw new UnauthorizedException('Refresh token is revoked or expired');
    }

    if (!stored.user.is_active) {
      throw new ForbiddenException('Account has been suspended');
    }

    // Rotate refresh token: revoke the old token before issuing a new pair
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revoked_at: new Date() },
    });

    const safeUser = mapSafeUser(stored.user);
    const tokens = await this.issueTokens(safeUser);

    await this.auditLogs.record({
      actorId: safeUser.id,
      action: 'AUTH_TOKEN_REFRESH',
      entityType: 'User',
      entityId: safeUser.id,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return { user: safeUser, ...tokens };
  }

  async logout(userId: string, dto: LogoutDto, meta?: RequestMeta) {
    if (dto.allDevices) {
      await this.prisma.refreshToken.updateMany({
        where: { user_id: userId, revoked_at: null },
        data: { revoked_at: new Date() },
      });
    } else if (dto.refreshToken) {
      await this.prisma.refreshToken.updateMany({
        where: {
          user_id: userId,
          token_hash: hashToken(dto.refreshToken),
          revoked_at: null,
        },
        data: { revoked_at: new Date() },
      });
    } else {
      await this.prisma.refreshToken.updateMany({
        where: { user_id: userId, revoked_at: null },
        data: { revoked_at: new Date() },
      });
    }

    await this.auditLogs.record({
      actorId: userId,
      action: 'AUTH_LOGOUT',
      entityType: 'User',
      entityId: userId,
      metadata: { allDevices: Boolean(dto.allDevices) },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return { loggedOut: true };
  }

  async forgotPassword(dto: ForgotPasswordDto, meta?: RequestMeta) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, is_active: true },
    });

    const message =
      'If an account matches that email address, password reset instructions have been prepared.';

    if (!user || !user.is_active) {
      return { message };
    }

    await this.prisma.passwordResetToken.updateMany({
      where: { user_id: user.id, used_at: null },
      data: { used_at: new Date() },
    });

    const rawToken = generateOpaqueToken(32);
    const expiresMinutes = Number(
      this.configService.get<string>('PASSWORD_RESET_EXPIRES_MINUTES') || 30,
    );

    await this.prisma.passwordResetToken.create({
      data: {
        user_id: user.id,
        token_hash: hashToken(rawToken),
        expires_at: new Date(Date.now() + expiresMinutes * 60 * 1000),
      },
    });

    await this.auditLogs.record({
      actorId: user.id,
      action: 'AUTH_PASSWORD_RESET_REQUESTED',
      entityType: 'User',
      entityId: user.id,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return {
      message,
      expiresInMinutes: expiresMinutes,
    };
  }

  async resetPassword(dto: ResetPasswordDto, meta?: RequestMeta) {
    const tokenHash = hashToken(dto.token);
    const resetRecord = await this.prisma.passwordResetToken.findUnique({
      where: { token_hash: tokenHash },
      select: { id: true, user_id: true, used_at: true, expires_at: true },
    });

    if (!resetRecord || resetRecord.used_at || resetRecord.expires_at <= new Date()) {
      throw new BadRequestException('Password reset token is invalid or expired');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: resetRecord.user_id },
        data: { password_hash: passwordHash },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: resetRecord.id },
        data: { used_at: new Date() },
      }),
      this.prisma.refreshToken.updateMany({
        where: { user_id: resetRecord.user_id, revoked_at: null },
        data: { revoked_at: new Date() },
      }),
    ]);

    await this.auditLogs.record({
      actorId: resetRecord.user_id,
      action: 'AUTH_PASSWORD_RESET_COMPLETED',
      entityType: 'User',
      entityId: resetRecord.user_id,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return { message: 'Password has been reset successfully. Please log in again.' };
  }

  async me(userId: string) {
    return this.usersService.getProfile(userId);
  }
}

import { Role, User } from '@prisma/client';
import { ConflictError, UnauthorizedError } from '../../utils/errors';
import { signToken } from '../../utils/jwt';
import { comparePassword, hashPassword } from '../../utils/password';
import { AuthRepository, authRepository } from './auth.repository';
import { LoginInput, RegisterInput } from './auth.validation';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  walletBalance: string;
  createdAt: Date;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    walletBalance: user.walletBalance.toString(),
    createdAt: user.createdAt,
  };
}

export class AuthService {
  constructor(private readonly repository: AuthRepository = authRepository) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const normalizedEmail = input.email.toLowerCase();
    const existing = await this.repository.findByEmail(normalizedEmail);

    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await hashPassword(input.password);

    // Public registration is strictly USER-only regardless of request payload
    const user = await this.repository.createUser({
      name: input.name,
      email: normalizedEmail,
      passwordHash,
      role: Role.USER,
    });

    const token = signToken({ userId: user.id, role: user.role });

    return {
      user: toPublicUser(user),
      token,
    };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const rawIdentifier = input.email.trim().toLowerCase();
    const normalizedEmail =
      rawIdentifier === 'demo123' ? 'demo123@eventhub.local' : rawIdentifier;
    const user = await this.repository.findByEmail(normalizedEmail);

    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const passwordMatches = await comparePassword(input.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const token = signToken({ userId: user.id, role: user.role });

    return {
      user: toPublicUser(user),
      token,
    };
  }
}

export const authService = new AuthService();

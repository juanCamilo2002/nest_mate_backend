import { applyDecorators } from '@nestjs/common';
import { Roles } from './roles.decorator';
import { UserRole } from 'src/modules/users/entities/user.entity';

export function IsLeader() {
  return applyDecorators(Roles(UserRole.LEADER));
}

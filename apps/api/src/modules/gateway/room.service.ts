import { Injectable } from '@nestjs/common';
import { Socket } from 'socket.io';
import { UserRole } from '@legalaid/shared';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

/**
 * Pure room-name helpers + the "which rooms does this socket join on connect"
 * logic (architecture §5.5, PRD §4.4). No Prisma/NestJS DI needed beyond what's
 * already on the authenticated socket, so this stays a small plain class.
 */
@Injectable()
export class RoomService {
  userRoom(userId: string): string {
    return `user:${userId}`;
  }

  caseRoom(caseId: string): string {
    return `case:${caseId}`;
  }

  poolRoom(domain: string, city: string): string {
    return `pool:${domain}:${city}`;
  }

  supervisorsRoom(city: string): string {
    return `supervisors:${city}`;
  }

  /**
   * Joins the fixed set of rooms a socket always belongs to, based on its
   * authenticated user's role and scope: always their personal room, plus
   * volunteer pool rooms / supervisor city rooms. case:<id> rooms are joined
   * on demand via case:subscribe, not here.
   */
  joinFixedRooms(socket: Socket, user: AuthenticatedUser): void {
    socket.join(this.userRoom(user.userId));

    if (user.role === UserRole.volunteer) {
      for (const domain of user.scope.domains) {
        for (const city of user.scope.cities) {
          socket.join(this.poolRoom(domain, city));
        }
      }
    }

    if (user.role === UserRole.supervisor) {
      for (const city of user.scope.cities) {
        socket.join(this.supervisorsRoom(city));
      }
    }
  }
}

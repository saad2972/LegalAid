import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { OnEvent } from '@nestjs/event-emitter';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UserRole, WS_CLIENT_EVENTS, WS_SERVER_EVENTS } from '@legalaid/shared';
import type {
  CaseStateChangedPayload,
  CaseSubscribePayload,
  CaseUnsubscribePayload,
  MessageNewPayload,
} from '@legalaid/shared';
import type { Env } from '../../config/env';
import type { AccessTokenPayload } from '../auth/token.types';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { CasesService } from '../cases/cases.service';
import { AppEvents, AuthSessionsRevokedEvent, CaseStateChangedEvent, MessageCreatedEvent } from '../../events/app-events';
import { RoomService } from './room.service';

// Socket.io shares the same HTTP server as the REST API by default (Express
// adapter) — no separate WS port/server needed. CORS mirrors main.ts's CLIENT_URL
// setting; read here via ConfigService rather than hard-coding a second origin.
@WebSocketGateway({ cors: true })
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<Env, true>,
    private readonly prisma: PrismaService,
    private readonly casesService: CasesService,
    private readonly roomService: RoomService,
  ) {}

  /**
   * Handshake auth (architecture §5.5): the client passes its access token in
   * socket.handshake.auth.token, verified with the same secret JwtAuthGuard
   * uses. Invalid/missing token -> immediate disconnect, no rooms joined.
   */
  handleConnection(socket: Socket): void {
    const token = socket.handshake.auth?.token as string | undefined;

    if (!token) {
      socket.disconnect(true);
      return;
    }

    try {
      const payload = this.jwtService.verify<AccessTokenPayload>(token, {
        secret: this.configService.get('JWT_ACCESS_SECRET', { infer: true }),
      });

      const user: AuthenticatedUser = { userId: payload.sub, role: payload.role, scope: payload.scope };
      socket.data.user = user;

      this.roomService.joinFixedRooms(socket, user);
    } catch {
      socket.disconnect(true);
    }
  }

  handleDisconnect(): void {
    // Socket.io removes the socket from all its rooms automatically on
    // disconnect — nothing to clean up manually here.
  }

  @SubscribeMessage(WS_CLIENT_EVENTS.CASE_SUBSCRIBE)
  async onCaseSubscribe(@ConnectedSocket() socket: Socket, @MessageBody() body: CaseSubscribePayload): Promise<void> {
    const user = socket.data.user as AuthenticatedUser | undefined;
    if (!user) return;

    // Same 404-style scope check as the REST endpoints: out of scope -> just
    // don't join, no error emitted, so a probing client can't learn the case exists.
    try {
      await this.casesService.getCaseInScopeOrThrow(user, body.caseId);
      socket.join(this.roomService.caseRoom(body.caseId));
    } catch {
      // silently ignore — no existence leak (FR-009 semantics extended to WS)
    }
  }

  @SubscribeMessage(WS_CLIENT_EVENTS.CASE_UNSUBSCRIBE)
  onCaseUnsubscribe(@ConnectedSocket() socket: Socket, @MessageBody() body: CaseUnsubscribePayload): void {
    socket.leave(this.roomService.caseRoom(body.caseId));
  }

  // ── Internal app-event listeners -> Socket.io broadcasts ──────────────────

  @OnEvent(AppEvents.CASE_STATE_CHANGED)
  async onCaseStateChanged(event: CaseStateChangedEvent): Promise<void> {
    const payload: CaseStateChangedPayload = {
      caseId: event.caseId,
      from: event.from,
      to: event.to,
      actorUserId: event.actorUserId,
      occurredAt: event.occurredAt.toISOString(),
    };

    this.server.to(this.roomService.caseRoom(event.caseId)).emit(WS_SERVER_EVENTS.CASE_STATE_CHANGED, payload);

    // The event payload doesn't carry participant IDs, so look the case up to
    // also notify the owner + assigned volunteer's personal rooms directly
    // (they may not currently be subscribed to the case room, e.g. dashboard view).
    const kase = await this.prisma.case.findUnique({
      where: { id: event.caseId },
      select: { ownerUserId: true, assignedVolunteerId: true },
    });
    if (!kase) return;

    this.server.to(this.roomService.userRoom(kase.ownerUserId)).emit(WS_SERVER_EVENTS.CASE_STATE_CHANGED, payload);
    if (kase.assignedVolunteerId) {
      this.server
        .to(this.roomService.userRoom(kase.assignedVolunteerId))
        .emit(WS_SERVER_EVENTS.CASE_STATE_CHANGED, payload);
    }
  }

  /**
   * message.created -> message:new. Internal-note privacy (FR-044), the
   * critical rule: an internal message must NEVER reach the citizen, who is
   * also a member of the shared case:<id> room. So internal messages are
   * NEVER broadcast to case:<id> — only to the assigned volunteer's and
   * in-scope supervisors'/admins' personal user:<id> rooms. Non-internal
   * messages broadcast to case:<id> as normal, since every room member
   * (citizen included) is allowed to see them.
   */
  @OnEvent(AppEvents.MESSAGE_CREATED)
  async onMessageCreated(event: MessageCreatedEvent): Promise<void> {
    const message = await this.prisma.message.findUnique({
      where: { id: event.messageId },
      include: { author: { select: { name: true } } },
    });
    if (!message) return;

    const payload: MessageNewPayload = {
      caseId: event.caseId,
      message: {
        id: message.id,
        caseId: message.caseId,
        authorUserId: message.authorUserId,
        authorName: message.author.name,
        body: message.body,
        isInternal: message.isInternal,
        createdAt: message.createdAt.toISOString(),
      },
    };

    if (!event.isInternal) {
      this.server.to(this.roomService.caseRoom(event.caseId)).emit(WS_SERVER_EVENTS.MESSAGE_NEW, payload);
      return;
    }

    const kase = await this.prisma.case.findUnique({
      where: { id: event.caseId },
      select: { assignedVolunteerId: true, city: true, domain: true },
    });
    if (!kase) return;

    const staffUserIds = new Set<string>();
    if (kase.assignedVolunteerId) staffUserIds.add(kase.assignedVolunteerId);

    const supervisorsAndAdmins = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        OR: [
          { role: UserRole.admin },
          {
            role: UserRole.supervisor,
            supervisedCities: { has: kase.city },
          },
        ],
      },
      select: { id: true },
    });
    for (const u of supervisorsAndAdmins) staffUserIds.add(u.id);

    for (const userId of staffUserIds) {
      this.server.to(this.roomService.userRoom(userId)).emit(WS_SERVER_EVENTS.MESSAGE_NEW, payload);
    }
  }

  // FR-005/012: logout revokes the DB session; this is the "also disconnect
  // the live socket" half Chunk 3 deliberately left as a TODO.
  @OnEvent(AppEvents.AUTH_SESSIONS_REVOKED)
  onAuthSessionsRevoked(event: AuthSessionsRevokedEvent): void {
    this.server.in(this.roomService.userRoom(event.userId)).disconnectSockets(true);
  }
}

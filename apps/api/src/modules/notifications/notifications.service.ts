import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';

interface PersistedNotification {
  id: string;
  type: string;
  payloadJson: unknown;
  readAt: Date | null;
  createdAt: Date;
}

// The DB only stores a `type` enum-ish string and a free-form JSON payload
// (see notifications-listener.ts for what actually gets created today: only
// 'case_state_changed', 'letter_sent' and 'ai_fallback' are emitted). The
// frontend bell/dropdown/centre page need a human-readable title/preview and a
// destination link per notification, so we build that view here rather than
// pushing type-specific rendering logic onto every frontend surface.
function toNotificationView(notification: PersistedNotification) {
  const payload = (notification.payloadJson ?? {}) as Record<string, any>;
  const caseId: string | undefined = payload.caseId;

  let title = notification.type;
  let preview: string | undefined;
  let href = caseId ? `/cases/${caseId}` : '/notifications';

  switch (notification.type) {
    case 'case_state_changed':
      title = 'Case status updated';
      preview = payload.from && payload.to ? `${payload.from} → ${payload.to}` : undefined;
      break;
    case 'letter_sent':
      title = 'Advisory letter approved and sent';
      href = caseId ? `/cases/${caseId}?tab=letters` : href;
      break;
    case 'ai_fallback': {
      const feature = typeof payload.feature === 'string' ? payload.feature.replace(/_/g, ' ') : undefined;
      title = 'AI drafting unavailable';
      preview = feature ? `Fell back to manual for ${feature}` : undefined;
      break;
    }
    case 'high_urgency_case':
      title = 'High-urgency case needs review';
      preview = payload.domain ? `${payload.domain} · ${payload.city}` : payload.city;
      break;
    case 'volunteer_queue_case':
      title = 'New case in your queue';
      preview = payload.domain ? `${payload.domain} · ${payload.city}` : payload.city;
      // Marks this link as arriving from a claim-queue alert so the case page
      // can detect a stale link (case already claimed by someone else) and
      // redirect back to the queue instead of rendering a confusing state.
      href = caseId ? `/cases/${caseId}?fromQueueNotification=1` : href;
      break;
    case 'case_claimed':
      title =
        payload.caseTitle && payload.volunteerName
          ? `${payload.caseTitle} claimed by ${payload.volunteerName}`
          : 'A volunteer lawyer has claimed your case';
      href = caseId ? `/cases/${caseId}?highlightVolunteer=1` : href;
      break;
    case 'appointment_booked':
      title = 'New appointment booked';
      href = caseId ? `/cases/${caseId}?tab=appointments` : href;
      break;
    case 'message_new':
      title = 'New message on case';
      href = caseId ? `/cases/${caseId}?tab=messages${payload.messageId ? `&highlight=${payload.messageId}` : ''}` : href;
      break;
    case 'document_uploaded':
      title = 'New document uploaded';
      href = caseId ? `/cases/${caseId}?tab=documents` : href;
      break;
    case 'appointment_reminder':
      title = 'Upcoming appointment';
      href = caseId ? `/cases/${caseId}?tab=appointments` : href;
      break;
    default:
      title = notification.type.replace(/_/g, ' ');
      break;
  }

  return {
    id: notification.id,
    type: notification.type,
    title,
    preview,
    href,
    unread: notification.readAt === null,
    createdAt: notification.createdAt.toISOString(),
  };
}

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  async createNotification(userId: string, type: string, payloadJson: any) {
    return this.prisma.notification.create({
      data: {
        userId,
        type,
        payloadJson,
        readAt: null,
      },
    });
  }

  async getNotifications(userId: string, limit = 30) {
    const [notifications, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: limit,
      }),
      this.prisma.notification.count({ where: { userId, readAt: null } }),
    ]);

    return {
      items: notifications.map(toNotificationView),
      unreadCount,
    };
  }

  async markAsRead(notificationId: string, userId: string) {
    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { readAt: new Date() },
    });
  }

  async getNotificationsSince(userId: string, since: Date) {
    const notifications = await this.prisma.notification.findMany({
      where: {
        userId,
        createdAt: { gt: since },
      },
      orderBy: { createdAt: 'asc' },
    });

    return notifications.map(toNotificationView);
  }
}

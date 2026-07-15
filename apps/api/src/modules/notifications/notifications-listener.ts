import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  AppEvents,
  AppointmentCreatedEvent,
  CaseAssignedEvent,
  DocumentUploadedEvent,
  MessageCreatedEvent,
} from '../../events/app-events';
import { NotificationsService } from './notifications.service';

@Injectable()
export class NotificationsListener {
  constructor(private notificationsService: NotificationsService) {}

  @OnEvent('case.state_changed')
  async onCaseStateChanged(payload: any) {
    // Citizen only — the volunteer is already actively working the case in
    // their own dashboard/queue, so a generic "status updated" push about a
    // change they likely caused themselves would just be noise.
    if (payload.caseOwnerId) {
      await this.notificationsService.createNotification(payload.caseOwnerId, 'case_state_changed', {
        caseId: payload.caseId,
        from: payload.from,
        to: payload.to,
        occurredAt: payload.occurredAt,
      });
    }
  }

  @OnEvent(AppEvents.CASE_ASSIGNED)
  async onCaseAssigned(payload: CaseAssignedEvent) {
    // A volunteer claimed/was assigned the case — let the citizen know their
    // advocate is in place and the chat is now live.
    await this.notificationsService.createNotification(payload.caseOwnerId, 'case_claimed', {
      caseId: payload.caseId,
      volunteerId: payload.volunteerId,
      caseTitle: payload.caseTitle,
      volunteerName: payload.volunteerName,
    });
  }

  @OnEvent(AppEvents.MESSAGE_CREATED)
  async onMessageCreated(payload: MessageCreatedEvent) {
    if (payload.isInternal) return; // internal notes never notify the citizen

    const recipientId =
      payload.authorUserId === payload.caseOwnerId ? payload.assignedVolunteerId : payload.caseOwnerId;
    if (!recipientId) return; // unclaimed case — no volunteer to notify yet

    await this.notificationsService.createNotification(recipientId, 'message_new', {
      caseId: payload.caseId,
      messageId: payload.messageId,
    });
  }

  @OnEvent(AppEvents.DOCUMENT_UPLOADED)
  async onDocumentUploaded(payload: DocumentUploadedEvent) {
    const recipientId =
      payload.uploaderUserId === payload.caseOwnerId ? payload.assignedVolunteerId : payload.caseOwnerId;
    if (!recipientId) return;

    await this.notificationsService.createNotification(recipientId, 'document_uploaded', {
      caseId: payload.caseId,
      documentId: payload.documentId,
    });
  }

  @OnEvent(AppEvents.APPOINTMENT_CREATED)
  async onAppointmentCreated(payload: AppointmentCreatedEvent) {
    // The citizen booked a slot — let the assigned volunteer know.
    await this.notificationsService.createNotification(payload.volunteerId, 'appointment_booked', {
      caseId: payload.caseId,
      appointmentId: payload.appointmentId,
      startsAt: payload.startsAt,
    });
  }

  @OnEvent(AppEvents.LETTER_APPROVED_SENT)
  async onLetterApproved(payload: any) {
    // Notify citizen and supervisors
    if (payload.caseOwnerId) {
      await this.notificationsService.createNotification(payload.caseOwnerId, 'letter_sent', {
        caseId: payload.caseId,
        letterId: payload.letterId,
      });
    }
  }

  @OnEvent('ai.fallback')
  async onAIFallback(payload: any) {
    // Notify supervisors only
    if (payload.userId) {
      await this.notificationsService.createNotification(payload.userId, 'ai_fallback', {
        feature: payload.feature,
        reasonCode: payload.reasonCode,
        caseId: payload.caseId,
      });
    }
  }
}

import {
  Controller,
  Get,
  Query,
  BadRequestException,
  Response,
} from '@nestjs/common';
import { Response as ExpressResponse } from 'express';
import { UserRole } from '@legalaid/shared';
import { ReportsService } from './reports.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { ReportQueryDto } from './dto/report-query.dto';

function parseDate(value: string | undefined, label: string): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (isNaN(date.getTime())) {
    throw new BadRequestException(`Invalid ${label} date`);
  }
  return date;
}

@Controller('reports')
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get('case-volume')
  @Roles(UserRole.supervisor, UserRole.admin)
  async getCaseVolume(
    @CurrentUser() actor: AuthenticatedUser,
    @Query() query: ReportQueryDto,
    @Response() res?: ExpressResponse,
  ) {
    const fromDate = parseDate(query.from, 'from');
    const toDate = parseDate(query.to, 'to');

    const data = await this.reportsService.getCaseVolume(actor, fromDate, toDate, query.groupBy ?? 'domain', query.city);

    if (res?.get('Accept')?.includes('text/csv')) {
      const csv = this.toCsv(['groupKey', 'count'], data);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="case-volume.csv"',
      );
      res.send(csv);
    } else {
      res?.json(data);
    }
  }

  @Get('resolution-time')
  @Roles(UserRole.supervisor, UserRole.admin)
  async getResolutionTime(
    @CurrentUser() actor: AuthenticatedUser,
    @Query() query: ReportQueryDto,
    @Response() res?: ExpressResponse,
  ) {
    const fromDate = parseDate(query.from, 'from');
    const toDate = parseDate(query.to, 'to');
    const data = await this.reportsService.getResolutionTime(actor, fromDate, toDate, query.city);

    if (res?.get('Accept')?.includes('text/csv')) {
      const csv = this.toCsv(
        ['caseId', 'volunteer', 'status', 'daysToResolve'],
        data.cases,
      );
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="resolution-time.csv"',
      );
      res.send(csv);
    } else {
      res?.json(data);
    }
  }

  @Get('outcomes')
  @Roles(UserRole.supervisor, UserRole.admin)
  async getOutcomes(
    @CurrentUser() actor: AuthenticatedUser,
    @Query() query: ReportQueryDto,
    @Response() res?: ExpressResponse,
  ) {
    const fromDate = parseDate(query.from, 'from');
    const toDate = parseDate(query.to, 'to');
    const data = await this.reportsService.getOutcomes(actor, fromDate, toDate, query.city);

    if (res?.get('Accept')?.includes('text/csv')) {
      const csv = this.toCsv(['outcome', 'count'], data);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="outcomes.csv"',
      );
      res.send(csv);
    } else {
      res?.json(data);
    }
  }

  @Get('utilisation')
  @Roles(UserRole.supervisor, UserRole.admin)
  async getUtilisation(
    @CurrentUser() actor: AuthenticatedUser,
    @Query() query: ReportQueryDto,
    @Response() res?: ExpressResponse,
  ) {
    const data = await this.reportsService.getUtilisation(actor, query.city);

    if (res?.get('Accept')?.includes('text/csv')) {
      const csv = this.toCsv(
        ['volunteerId', 'volunteerName', 'assignedCases', 'capacity', 'utilisation'],
        data,
      );
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="utilisation.csv"',
      );
      res.send(csv);
    } else {
      res?.json(data);
    }
  }

  @Get('case-state-history')
  @Roles(UserRole.supervisor, UserRole.admin)
  async getCaseStateHistory(
    @CurrentUser() actor: AuthenticatedUser,
    @Query() query: ReportQueryDto,
    @Response() res?: ExpressResponse,
  ) {
    const fromDate = parseDate(query.from, 'from');
    const toDate = parseDate(query.to, 'to');
    const data = await this.reportsService.getCaseStateHistory(actor, fromDate, toDate, query.city);

    if (res?.get('Accept')?.includes('text/csv')) {
      const csv = this.toCsv(['caseId', 'fromState', 'toState', 'actorName', 'reason', 'occurredAt'], data);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="case-state-history.csv"',
      );
      res.send(csv);
    } else {
      res?.json(data);
    }
  }

  @Get('ai-interaction-log')
  @Roles(UserRole.supervisor, UserRole.admin)
  async getAIInteractionLog(
    @CurrentUser() actor: AuthenticatedUser,
    @Query() query: ReportQueryDto,
    @Response() res?: ExpressResponse,
  ) {
    const fromDate = parseDate(query.from, 'from');
    const toDate = parseDate(query.to, 'to');
    const data = await this.reportsService.getAIInteractionLog(actor, fromDate, toDate, query.city);

    if (res?.get('Accept')?.includes('text/csv')) {
      const csv = this.toCsv(['id', 'caseId', 'feature', 'status', 'reasonCode', 'latencyMs', 'createdAt'], data);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="ai-interaction-log.csv"',
      );
      res.send(csv);
    } else {
      res?.json(data);
    }
  }

  private toCsv(headers: string[], rows: any[]): string {
    const headerLine = headers.join(',');
    const lines = rows.map((row) =>
      headers
        .map((h) => {
          const val = row[h] || '';
          return typeof val === 'string' && val.includes(',')
            ? `"${val.replace(/"/g, '""')}"`
            : val;
        })
        .join(','),
    );
    return [headerLine, ...lines].join('\n');
  }
}

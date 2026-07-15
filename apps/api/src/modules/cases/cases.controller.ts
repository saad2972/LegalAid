import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@legalaid/shared';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { CasesService } from './cases.service';
import {
  AssignCaseDto,
  CreateCaseDto,
  ListCasesQueryDto,
  ReopenCaseDto,
  SubmitOutcomeDto,
  TransitionCaseDto,
} from './dto';

@ApiTags('cases')
@ApiBearerAuth()
@Controller('cases')
export class CasesController {
  constructor(private readonly casesService: CasesService) {}

  @Post()
  @Roles(UserRole.citizen)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit a new case (FR-020). No AI classifier yet — case starts NEW, needsHumanTriage=true.' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateCaseDto) {
    return this.casesService.create(user, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List cases, scope-filtered by role (FR-021 + queue rules per PRD §3.3)' })
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: ListCasesQueryDto) {
    return this.casesService.list(user, query);
  }

  // Must be registered before ':id' below — otherwise Nest would match
  // GET /cases/urgent-alerts as findOne(id='urgent-alerts').
  @Get('urgent-alerts')
  @Roles(UserRole.supervisor, UserRole.admin)
  @ApiOperation({ summary: 'Unclaimed high-urgency cases (2h+ supervisor / 4h+ admin) and in-progress cases with a document flagged urgent' })
  getUrgentAlerts(@CurrentUser() user: AuthenticatedUser) {
    return this.casesService.getUrgentAlerts(user);
  }

  // Also registered before ':id' for the same reason as urgent-alerts above.
  @Get('city-bottlenecks')
  @Roles(UserRole.admin)
  @ApiOperation({ summary: 'Admin System Bottlenecks — cities where volunteer capacity utilisation exceeds 90%' })
  getCityBottlenecks() {
    return this.casesService.getCityCapacityBottlenecks();
  }

  // Also registered before ':id' for the same reason as urgent-alerts above.
  @Get('admin-dashboard-summary')
  @Roles(UserRole.admin)
  @ApiOperation({ summary: 'Admin Dashboard info cards — total active cases, unassigned cases, active volunteers, total users' })
  getAdminDashboardSummary() {
    return this.casesService.getAdminDashboardSummary();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Case detail: fields, classification, status history (FR-022). 404 if out of scope.' })
  findOne(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.casesService.findOne(user, id);
  }

  @Post(':id/claim')
  @Roles(UserRole.volunteer)
  @ApiOperation({ summary: 'Volunteer claims a TRIAGED case from their queue (FR-023)' })
  claim(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.casesService.claim(user, id);
  }

  @Post(':id/assign')
  @Roles(UserRole.supervisor, UserRole.admin)
  @ApiOperation({ summary: 'Supervisor/admin assigns or reassigns a case to a volunteer (FR-024/029)' })
  assign(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: AssignCaseDto) {
    return this.casesService.assign(user, id, dto);
  }

  @Post(':id/release')
  @Roles(UserRole.volunteer, UserRole.supervisor)
  @ApiOperation({ summary: 'Release a claimed case back to the TRIAGED queue (FR-025)' })
  release(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.casesService.release(user, id);
  }

  @Post(':id/transition')
  @ApiOperation({
    summary:
      'Generic state transition (FR-026) — manual triage (NEW->TRIAGED with domain/urgency), AWAITING_CITIZEN moves, close, reopen, restore.',
  })
  transition(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: TransitionCaseDto) {
    return this.casesService.transitionGeneric(user, id, dto);
  }

  @Post(':id/outcome')
  @Roles(UserRole.volunteer)
  @ApiOperation({ summary: 'Volunteer submits an outcome, resolving the case directly (FR-027)' })
  submitOutcome(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: SubmitOutcomeDto) {
    return this.casesService.submitOutcome(user, id, dto);
  }

  @Post(':id/reopen')
  @Roles(UserRole.supervisor, UserRole.admin)
  @ApiOperation({ summary: 'Reopen a RESOLVED case within 30 days (FR-034)' })
  reopen(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: ReopenCaseDto) {
    return this.casesService.reopen(user, id, dto.reason);
  }

  @Get(':id/audit')
  @Roles(UserRole.supervisor, UserRole.admin)
  @ApiOperation({ summary: 'Case audit trail — CaseStateHistory rows (richer cross-entity audit view arrives in Chunk 13)' })
  getAudit(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.casesService.getAudit(user, id);
  }

  @Get(':id/outcome-prediction')
  @Roles(UserRole.volunteer, UserRole.supervisor)
  @ApiOperation({ summary: 'AI Outcome Predictor — deterministic likelihood estimate from historical outcomes, not a model call' })
  getOutcomePrediction(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.casesService.getOutcomePrediction(user, id);
  }
}

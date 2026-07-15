import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@legalaid/shared';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { VolunteerApplicationsService } from './volunteer-applications.service';
import { ListApplicationsQueryDto } from './dto/list-applications-query.dto';

@ApiTags('applications')
@ApiBearerAuth()
@Controller('applications')
@Roles(UserRole.admin, UserRole.supervisor)
export class VolunteerApplicationsController {
  constructor(private readonly volunteerApplicationsService: VolunteerApplicationsService) {}

  @Get()
  @ApiOperation({ summary: 'List volunteer applications — admin sees all, supervisor sees only their scoped domains' })
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: ListApplicationsQueryDto) {
    return this.volunteerApplicationsService.list(user, query.status);
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Approve a pending application — creates the volunteer User account' })
  approve(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.volunteerApplicationsService.approve(user, id);
  }

  @Post(':id/reject')
  @ApiOperation({ summary: 'Reject a pending application — no User is created' })
  reject(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.volunteerApplicationsService.reject(user, id);
  }
}

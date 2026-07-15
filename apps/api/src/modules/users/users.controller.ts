import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@legalaid/shared';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { UsersService } from './users.service';
import {
  UpdateMeDto,
  CreateUserDto,
  UpdateUserDto,
  SetCapacityDto,
  CreateInviteDto,
  ListUsersQueryDto,
} from './dto';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get your own profile' })
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.getMe(user.userId);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update your own name/phone (role and scope fields are not self-editable)' })
  updateMe(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateMeDto) {
    return this.usersService.updateMe(user.userId, dto);
  }

  @Get()
  @Roles(UserRole.admin, UserRole.supervisor)
  @ApiOperation({ summary: 'List users — admin sees everyone (optionally filtered by role/city), supervisor sees only their scoped volunteers' })
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: ListUsersQueryDto) {
    return this.usersService.list(user, query.page ?? 1, query.pageSize ?? 20, { role: query.role, city: query.city });
  }

  @Post()
  @Roles(UserRole.admin)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Admin directly creates a supervisor or admin account (PRD §3.5)' })
  create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  @Patch(':id')
  @Roles(UserRole.admin)
  @ApiOperation({ summary: 'Admin edits any user (role-specific fields, activation status)' })
  update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.admin)
  @ApiOperation({ summary: 'Soft-delete a user (refused for volunteers with active cases, and for self-deletion)' })
  remove(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string) {
    return this.usersService.softDelete(actor, id);
  }

  @Put(':id/capacity')
  @Roles(UserRole.admin, UserRole.supervisor)
  @ApiOperation({ summary: 'Set a volunteer capacity limit (FR-030) — supervisor must be in scope, else 404' })
  setCapacity(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: SetCapacityDto) {
    return this.usersService.setCapacity(user, id, dto.maxActiveCases);
  }

  @Post('invites')
  @Roles(UserRole.admin, UserRole.supervisor)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Issue a volunteer invite (FR-002) — returns the raw token once, out-of-band delivery' })
  createInvite(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateInviteDto) {
    return this.usersService.createInvite(user, dto);
  }

  @Get('invites')
  @Roles(UserRole.admin, UserRole.supervisor)
  @ApiOperation({ summary: 'List invites — admin sees all, supervisor sees only invites they issued' })
  listInvites(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.listInvites(user);
  }
}

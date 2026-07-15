import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { MessagesService } from './messages.service';
import { CreateMessageDto, MessagesSinceQueryDto } from './dto';

@ApiTags('messages')
@ApiBearerAuth()
@Controller('cases/:id/messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Post a message on a case thread (FR-040); isInternal=true is staff-only (FR-044)' })
  create(@CurrentUser() user: AuthenticatedUser, @Param('id') caseId: string, @Body() dto: CreateMessageDto) {
    return this.messagesService.create(user, caseId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List a case thread, scope-filtered; citizens never see isInternal notes (FR-044)' })
  list(@CurrentUser() user: AuthenticatedUser, @Param('id') caseId: string) {
    return this.messagesService.list(user, caseId);
  }

  @Get('since')
  @ApiOperation({ summary: 'Reconnection catch-up: messages created after ?ts= (FR-084)' })
  listSince(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') caseId: string,
    @Query() query: MessagesSinceQueryDto,
  ) {
    return this.messagesService.listSince(user, caseId, query.ts);
  }
}

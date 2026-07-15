import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Param,
  Body,
  NotFoundException,
} from '@nestjs/common';
import { LettersService } from './letters.service';
import { CreateLetterDto } from './dto/create-letter.dto';
import { UpdateLetterDto } from './dto/update-letter.dto';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { CasesService } from '../cases/cases.service';
import { UserRole } from '@legalaid/shared';

@Controller('cases/:caseId/letters')
export class LettersController {
  constructor(
    private lettersService: LettersService,
    private casesService: CasesService,
  ) {}

  @Post()
  async createLetter(
    @Param('caseId') caseId: string,
    @Body() dto: CreateLetterDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    // Verify user can access this case (and is a volunteer assigned to it)
    const caseRecord = await this.casesService.getCaseInScopeOrThrow(user, caseId);

    if (user.role !== UserRole.volunteer) {
      throw new NotFoundException();
    }

    return this.lettersService.createLetter(caseId, user.userId, dto);
  }

  @Get()
  async getLetters(
    @Param('caseId') caseId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    // Verify access to case
    await this.casesService.getCaseInScopeOrThrow(user, caseId);

    const letters = await this.lettersService.getLettersForCase(caseId);

    // Filter draft letters from citizen view (only approved ones visible)
    if (user.role === UserRole.citizen) {
      return letters.filter(l => l.status !== 'draft');
    }

    return letters;
  }

  @Patch(':letterId')
  async updateLetter(
    @Param('caseId') caseId: string,
    @Param('letterId') letterId: string,
    @Body() dto: UpdateLetterDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.casesService.getCaseInScopeOrThrow(user, caseId);

    const letter = await this.lettersService.getLetterById(letterId);
    if (!letter || letter.caseId !== caseId) {
      throw new NotFoundException();
    }

    return this.lettersService.updateLetter(letterId, user.userId, dto);
  }

  @Post(':letterId/approve')
  async approveLetter(
    @Param('caseId') caseId: string,
    @Param('letterId') letterId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.casesService.getCaseInScopeOrThrow(user, caseId);

    const letter = await this.lettersService.getLetterById(letterId);
    if (!letter || letter.caseId !== caseId) {
      throw new NotFoundException();
    }

    return this.lettersService.approveLetter(letterId, user.userId);
  }

  @Post(':letterId/draft-ai')
  async draftWithAi(
    @Param('caseId') caseId: string,
    @Param('letterId') letterId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.casesService.getCaseInScopeOrThrow(user, caseId);

    const letter = await this.lettersService.getLetterById(letterId);
    if (!letter || letter.caseId !== caseId) {
      throw new NotFoundException();
    }

    return this.lettersService.draftWithAi(letterId, user.userId, user.userId);
  }

  @Delete(':letterId')
  async deleteLetter(
    @Param('caseId') caseId: string,
    @Param('letterId') letterId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.casesService.getCaseInScopeOrThrow(user, caseId);

    const letter = await this.lettersService.getLetterById(letterId);
    if (!letter || letter.caseId !== caseId) {
      throw new NotFoundException();
    }

    return this.lettersService.deleteLetter(letterId, user.userId);
  }
}

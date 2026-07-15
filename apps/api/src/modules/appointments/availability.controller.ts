import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Param,
  Body,
  NotFoundException,
} from '@nestjs/common';
import { AvailabilityService } from './availability.service';
import { CreateAvailabilityDto } from './dto/create-availability.dto';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@legalaid/shared';

@Controller('availability')
export class AvailabilityController {
  constructor(private availabilityService: AvailabilityService) {}

  @Post()
  @Roles(UserRole.volunteer)
  async createAvailability(
    @Body() dto: CreateAvailabilityDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.availabilityService.createAvailability(user.userId, dto);
  }

  @Get()
  @Roles(UserRole.volunteer)
  async getOwnAvailability(@CurrentUser() user: AuthenticatedUser) {
    return this.availabilityService.getAvailabilityForVolunteer(user.userId);
  }

  @Put(':availabilityId')
  @Roles(UserRole.volunteer)
  async updateAvailability(
    @Param('availabilityId') availabilityId: string,
    @Body() dto: Partial<CreateAvailabilityDto>,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const existing = await this.availabilityService.getAvailabilityForVolunteer(user.userId);
    if (!existing.some(a => a.id === availabilityId)) {
      throw new NotFoundException();
    }

    const result = await this.availabilityService.updateAvailability(availabilityId, user.userId, dto);
    if (result.count === 0) {
      throw new NotFoundException();
    }

    return { success: true };
  }

  @Delete(':availabilityId')
  @Roles(UserRole.volunteer)
  async deleteAvailability(
    @Param('availabilityId') availabilityId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const result = await this.availabilityService.deleteAvailability(availabilityId, user.userId);
    if (result.count === 0) {
      throw new NotFoundException();
    }

    return { success: true };
  }
}

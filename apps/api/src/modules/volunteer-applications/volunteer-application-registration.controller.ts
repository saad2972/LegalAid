import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { VolunteerApplicationsService } from './volunteer-applications.service';
import { CreateVolunteerApplicationDto } from './dto/create-volunteer-application.dto';

@ApiTags('auth')
@Controller('auth/register')
export class VolunteerApplicationRegistrationController {
  constructor(private readonly volunteerApplicationsService: VolunteerApplicationsService) {}

  @Public()
  @Post('volunteer-application')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Open volunteer application (pending supervisor/admin review — no User or JWT issued yet)',
  })
  apply(@Body() dto: CreateVolunteerApplicationDto): Promise<{ message: string }> {
    return this.volunteerApplicationsService.apply(dto);
  }
}

import { Controller, Get } from '@nestjs/common';
import { Public } from '../../common/decorators/public.decorator';
import { CitiesService } from './cities.service';

@Controller('config')
export class AppConfigController {
  constructor(private readonly citiesService: CitiesService) {}

  @Public()
  @Get('cities')
  getCities(): { cities: string[] } {
    return { cities: this.citiesService.getCanonicalCities() };
  }
}

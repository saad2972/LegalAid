import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class CitiesService {
  constructor(private readonly configService: ConfigService) {}

  getCanonicalCities(): string[] {
    // No local fallback here — CITIES always comes from env.ts's validated
    // Env schema (which has its own default), so there's a single source of
    // truth instead of two defaults that can silently drift apart.
    const raw = this.configService.get<string>('CITIES')!;
    return raw
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
  }

  isValidCity(city: string): boolean {
    return this.getCanonicalCities().includes(city);
  }
}

import { TestBed } from '@angular/core/testing';
import { TimeUnitsFormatService } from '@features/settings/services/time-units-format/time-units-format.service';
import { TimeFormatPipe } from './time-format-pipe';

describe('TimeFormatPipe', () => {
  let pipe: TimeFormatPipe;
  let timeFormatService: TimeUnitsFormatService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [TimeUnitsFormatService],
    });
    timeFormatService = TestBed.inject(TimeUnitsFormatService);
    pipe = TestBed.runInInjectionContext(() => new TimeFormatPipe());
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create an instance', () => {
    expect(pipe).toBeTruthy();
  });

  it('should return empty string for null, undefined or empty input', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
    expect(pipe.transform('')).toBe('');
  });

  it('should format HH:mm according to 24h and 12h setting', () => {
    timeFormatService.setTimeFormat('24h');
    expect(pipe.transform('15:30')).toBe('15:30');

    timeFormatService.setTimeFormat('12h');
    expect(pipe.transform('15:30')).toBe('3:30 PM');
  });

  it('should extract HH:mm from dateTime string when extractTimeFromDateTime is true', () => {
    timeFormatService.setTimeFormat('24h');
    expect(pipe.transform('2026-11-29 15:00:00', true)).toBe('15:00');

    timeFormatService.setTimeFormat('12h');
    expect(pipe.transform('2026-11-29 15:00:00', true)).toBe('3:00 PM');
  });
});

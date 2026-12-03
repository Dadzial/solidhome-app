import { TestBed } from '@angular/core/testing';
import { AirUnitsFormatService } from '@features/settings/services/air-units-format/air-units-format.service';
import { AirFormatPipe } from './air-format.pipe';

describe('AirFormatPipe', () => {
  let pipe: AirFormatPipe;
  let airUnitsFormatService: AirUnitsFormatService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [AirUnitsFormatService],
    });
    airUnitsFormatService = TestBed.inject(AirUnitsFormatService);
    pipe = TestBed.runInInjectionContext(() => new AirFormatPipe());
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create an instance', () => {
    expect(pipe).toBeTruthy();
  });

  it('should return "--" for null or undefined values', () => {
    expect(pipe.transform(null, 'temperature')).toBe('--');
    expect(pipe.transform(undefined, 'pressure')).toBe('--');
  });

  it('should format temperature in °C and °F with and without unit', () => {
    airUnitsFormatService.setTemperatureFormat('C');
    expect(pipe.transform(25, 'temperature')).toBe('25 °C');
    expect(pipe.transform(22.34, 'temperature', false)).toBe('22.3');

    airUnitsFormatService.setTemperatureFormat('F');
    expect(pipe.transform(25, 'temperature')).toBe('77 °F');
    expect(pipe.transform(20, 'temperature', false)).toBe('68');
  });

  it('should format pressure in hPa and mmHg', () => {
    airUnitsFormatService.setPressureFormat('hPa');
    expect(pipe.transform(1013, 'pressure')).toBe('1013 hPa');
    expect(pipe.transform(1013, 'pressure', false)).toBe('1013');

    airUnitsFormatService.setPressureFormat('mmHg');
    expect(pipe.transform(1013, 'pressure')).toBe('759.8 mmHg');
    expect(pipe.transform(1013, 'pressure', false)).toBe('759.8');
  });

  it('should format humidity in % and g/m³ using tempC', () => {
    airUnitsFormatService.setHumidityFormat('%');
    expect(pipe.transform(50, 'humidity')).toBe('50 %');
    expect(pipe.transform(50, 'humidity', false)).toBe('50');

    airUnitsFormatService.setHumidityFormat('g/m³');
    expect(pipe.transform(50, 'humidity', true, 20)).toBe('8.6 g/m³');
    expect(pipe.transform(50, 'humidity', false, 20)).toBe('8.6');
    expect(pipe.transform(50, 'humidity')).toBe('--');
  });
});

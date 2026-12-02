import { TestBed } from '@angular/core/testing';
import { AirUnitsFormatService } from './air-units-format.service';

describe('AirUnitsFormatService', () => {
  let service: AirUnitsFormatService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [AirUnitsFormatService],
    });
    service = TestBed.inject(AirUnitsFormatService);
  });

  afterEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('should be created with default units', () => {
    expect(service).toBeTruthy();
    expect(service.temperatureUnit()).toBe('C');
    expect(service.pressureUnit()).toBe('hPa');
    expect(service.humidityUnit()).toBe('%');
  });

  describe('initialization from localStorage', () => {
    it('should initialize with saved units when present in localStorage', () => {
      localStorage.setItem('solidhome-temperature-unit', 'F');
      localStorage.setItem('solidhome-pressure-unit', 'mmHg');
      localStorage.setItem('solidhome-humidity-unit', 'g/m³');

      const customService = new AirUnitsFormatService();
      expect(customService.temperatureUnit()).toBe('F');
      expect(customService.pressureUnit()).toBe('mmHg');
      expect(customService.humidityUnit()).toBe('g/m³');
    });

    it('should fallback to defaults when localStorage contains invalid units', () => {
      localStorage.setItem('solidhome-temperature-unit', 'K');
      localStorage.setItem('solidhome-pressure-unit', 'bar');
      localStorage.setItem('solidhome-humidity-unit', 'invalid');

      const customService = new AirUnitsFormatService();
      expect(customService.temperatureUnit()).toBe('C');
      expect(customService.pressureUnit()).toBe('hPa');
      expect(customService.humidityUnit()).toBe('%');
    });
  });

  describe('setters', () => {
    it('should update temperatureUnit signal and persist to localStorage', () => {
      service.setTemperatureUnit('F');

      expect(service.temperatureUnit()).toBe('F');
      expect(localStorage.getItem('solidhome-temperature-unit')).toBe('F');

      service.setTemperatureUnit('C');

      expect(service.temperatureUnit()).toBe('C');
      expect(localStorage.getItem('solidhome-temperature-unit')).toBe('C');
    });

    it('should update pressureUnit signal and persist to localStorage', () => {
      service.setPressureUnit('mmHg');

      expect(service.pressureUnit()).toBe('mmHg');
      expect(localStorage.getItem('solidhome-pressure-unit')).toBe('mmHg');

      service.setPressureUnit('hPa');

      expect(service.pressureUnit()).toBe('hPa');
      expect(localStorage.getItem('solidhome-pressure-unit')).toBe('hPa');
    });

    it('should update humidityUnit signal and persist to localStorage', () => {
      service.setHumidityUnit('g/m³');

      expect(service.humidityUnit()).toBe('g/m³');
      expect(localStorage.getItem('solidhome-humidity-unit')).toBe('g/m³');

      service.setHumidityUnit('%');

      expect(service.humidityUnit()).toBe('%');
      expect(localStorage.getItem('solidhome-humidity-unit')).toBe('%');
    });
  });

  describe('formatAirUnit', () => {
    it('should return "--" when value is null, undefined or NaN', () => {
      expect(service.formatAirUnit('temperature', null)).toBe('--');
      expect(service.formatAirUnit('pressure', undefined)).toBe('--');
      expect(service.formatAirUnit('humidity', Number.NaN)).toBe('--');
    });

    describe('temperature', () => {
      it('should format temperature in °C by default with and without unit', () => {
        expect(service.formatAirUnit('temperature', 25.0)).toBe('25 °C');
        expect(service.formatAirUnit('temperature', 22.34, false)).toBe('22.3');
      });

      it('should convert temperature to °F when unit is "F"', () => {
        service.setTemperatureUnit('F');

        expect(service.formatAirUnit('temperature', 25)).toBe('77 °F');
        expect(service.formatAirUnit('temperature', 0)).toBe('32 °F');
        expect(service.formatAirUnit('temperature', 20, false)).toBe('68');
      });
    });

    describe('pressure', () => {
      it('should format pressure in hPa by default with and without unit', () => {
        expect(service.formatAirUnit('pressure', 1013)).toBe('1013 hPa');
        expect(service.formatAirUnit('pressure', 1013.4, false)).toBe('1013.4');
      });

      it('should convert pressure to mmHg when unit is "mmHg"', () => {
        service.setPressureUnit('mmHg');

        expect(service.formatAirUnit('pressure', 1013.25)).toBe('760 mmHg');
        expect(service.formatAirUnit('pressure', 1000, false)).toBe('750.1');
      });
    });

    describe('humidity', () => {
      it('should format humidity in % by default with and without unit', () => {
        expect(service.formatAirUnit('humidity', 55)).toBe('55 %');
        expect(service.formatAirUnit('humidity', 55.4, false)).toBe('55.4');
      });

      it('should convert humidity to g/m³ when unit is "g/m³" and tempC is provided', () => {
        service.setHumidityUnit('g/m³');

        expect(service.formatAirUnit('humidity', 50, true, 20)).toBe('8.6 g/m³');
        expect(service.formatAirUnit('humidity', 50, false, 20)).toBe('8.6');
      });

      it('should return "--" when unit is "g/m³" and tempC is missing or invalid', () => {
        service.setHumidityUnit('g/m³');

        expect(service.formatAirUnit('humidity', 50)).toBe('--');
        expect(service.formatAirUnit('humidity', 50, true, null)).toBe('--');
        expect(service.formatAirUnit('humidity', 50, true, Number.NaN)).toBe('--');
      });
    });
  });
});

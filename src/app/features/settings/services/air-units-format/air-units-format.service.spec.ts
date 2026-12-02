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
    expect(service.temperatureFormat()).toBe('C');
    expect(service.pressureFormat()).toBe('hPa');
    expect(service.humidityFormat()).toBe('%');
  });

  describe('initialization from localStorage', () => {
    it('should initialize with saved units when present in localStorage', () => {
      localStorage.setItem('solidhome-temperature-unit', 'F');
      localStorage.setItem('solidhome-pressure-unit', 'mmHg');
      localStorage.setItem('solidhome-humidity-unit', 'g/m³');

      const customService = new AirUnitsFormatService();
      expect(customService.temperatureFormat()).toBe('F');
      expect(customService.pressureFormat()).toBe('mmHg');
      expect(customService.humidityFormat()).toBe('g/m³');
    });

    it('should fallback to defaults when localStorage contains invalid units', () => {
      localStorage.setItem('solidhome-temperature-unit', 'K');
      localStorage.setItem('solidhome-pressure-unit', 'bar');
      localStorage.setItem('solidhome-humidity-unit', 'invalid');

      const customService = new AirUnitsFormatService();
      expect(customService.temperatureFormat()).toBe('C');
      expect(customService.pressureFormat()).toBe('hPa');
      expect(customService.humidityFormat()).toBe('%');
    });
  });

  describe('setters', () => {
    it('should update temperatureFormat signal and persist to localStorage', () => {
      service.setTemperatureFormat('F');

      expect(service.temperatureFormat()).toBe('F');
      expect(localStorage.getItem('solidhome-temperature-unit')).toBe('F');

      service.setTemperatureFormat('C');

      expect(service.temperatureFormat()).toBe('C');
      expect(localStorage.getItem('solidhome-temperature-unit')).toBe('C');
    });

    it('should update pressureFormat signal and persist to localStorage', () => {
      service.setPressureFormat('mmHg');

      expect(service.pressureFormat()).toBe('mmHg');
      expect(localStorage.getItem('solidhome-pressure-unit')).toBe('mmHg');

      service.setPressureFormat('hPa');

      expect(service.pressureFormat()).toBe('hPa');
      expect(localStorage.getItem('solidhome-pressure-unit')).toBe('hPa');
    });

    it('should update humidityFormat signal and persist to localStorage', () => {
      service.setHumidityFormat('g/m³');

      expect(service.humidityFormat()).toBe('g/m³');
      expect(localStorage.getItem('solidhome-humidity-unit')).toBe('g/m³');

      service.setHumidityFormat('%');

      expect(service.humidityFormat()).toBe('%');
      expect(localStorage.getItem('solidhome-humidity-unit')).toBe('%');
    });
  });

  describe('formatAirString', () => {
    it('should return "--" when value is null, undefined or NaN', () => {
      expect(service.formatAirString('temperature', null)).toBe('--');
      expect(service.formatAirString('pressure', undefined)).toBe('--');
      expect(service.formatAirString('humidity', Number.NaN)).toBe('--');
    });

    describe('temperature', () => {
      it('should format temperature in °C by default with and without unit', () => {
        expect(service.formatAirString('temperature', 25.0)).toBe('25 °C');
        expect(service.formatAirString('temperature', 22.34, false)).toBe('22.3');
      });

      it('should convert temperature to °F when unit is "F"', () => {
        service.setTemperatureFormat('F');

        expect(service.formatAirString('temperature', 25)).toBe('77 °F');
        expect(service.formatAirString('temperature', 0)).toBe('32 °F');
        expect(service.formatAirString('temperature', 20, false)).toBe('68');
      });
    });

    describe('pressure', () => {
      it('should format pressure in hPa by default with and without unit', () => {
        expect(service.formatAirString('pressure', 1013)).toBe('1013 hPa');
        expect(service.formatAirString('pressure', 1013.4, false)).toBe('1013.4');
      });

      it('should convert pressure to mmHg when unit is "mmHg"', () => {
        service.setPressureFormat('mmHg');

        expect(service.formatAirString('pressure', 1013.25)).toBe('760 mmHg');
        expect(service.formatAirString('pressure', 1000, false)).toBe('750.1');
      });
    });

    describe('humidity', () => {
      it('should format humidity in % by default with and without unit', () => {
        expect(service.formatAirString('humidity', 55)).toBe('55 %');
        expect(service.formatAirString('humidity', 55.4, false)).toBe('55.4');
      });

      it('should convert humidity to g/m³ when unit is "g/m³" and tempC is provided', () => {
        service.setHumidityFormat('g/m³');

        expect(service.formatAirString('humidity', 50, true, 20)).toBe('8.6 g/m³');
        expect(service.formatAirString('humidity', 50, false, 20)).toBe('8.6');
      });

      it('should return "--" when unit is "g/m³" and tempC is missing or invalid', () => {
        service.setHumidityFormat('g/m³');

        expect(service.formatAirString('humidity', 50)).toBe('--');
        expect(service.formatAirString('humidity', 50, true, null)).toBe('--');
        expect(service.formatAirString('humidity', 50, true, Number.NaN)).toBe('--');
      });
    });
  });
});

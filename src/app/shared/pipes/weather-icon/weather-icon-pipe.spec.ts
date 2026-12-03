import { WeatherIconPipe } from './weather-icon-pipe';

describe('WeatherIconPipe', () => {
  let pipe: WeatherIconPipe;

  beforeEach(() => {
    pipe = new WeatherIconPipe();
  });

  it('should create an instance', () => {
    expect(pipe).toBeTruthy();
  });

  it('should return default weather.svg for empty, null, undefined or unknown codes', () => {
    expect(pipe.transform(undefined)).toBe('assets/icons/weather.svg');
    expect(pipe.transform(null)).toBe('assets/icons/weather.svg');
    expect(pipe.transform('')).toBe('assets/icons/weather.svg');
    expect(pipe.transform('99d')).toBe('assets/icons/weather.svg');
  });

  it('should map OpenWeatherMap icon codes to local SVG paths', () => {
    expect(pipe.transform('01d')).toBe('assets/icons/weather_sun.svg');
    expect(pipe.transform('01n')).toBe('assets/icons/weather_moon.svg');
    expect(pipe.transform('02d')).toBe('assets/icons/cloud_sun.svg');
    expect(pipe.transform('02n')).toBe('assets/icons/cloud_moon.svg');
    expect(pipe.transform('03d')).toBe('assets/icons/cloud.svg');
    expect(pipe.transform('04d')).toBe('assets/icons/cloudy.svg');
    expect(pipe.transform('09d')).toBe('assets/icons/drizzle.svg');
    expect(pipe.transform('10d')).toBe('assets/icons/cloud_sun_rain.svg');
    expect(pipe.transform('10n')).toBe('assets/icons/cloud_moon_rain.svg');
    expect(pipe.transform('11d')).toBe('assets/icons/thunderstorm.svg');
    expect(pipe.transform('13d')).toBe('assets/icons/snow.svg');
    expect(pipe.transform('50d')).toBe('assets/icons/mist.svg');
  });
});

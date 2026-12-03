import { Pipe, PipeTransform } from '@angular/core';

/**
 * Pipe mapujący kod ikony OpenWeatherMap (np. `'01d'`, `'10n'`)
 * na ścieżkę lokalnej ikony SVG w aplikacji.
 */
@Pipe({
  name: 'weatherIcon',
  standalone: true,
  pure: true,
})
export class WeatherIconPipe implements PipeTransform {
  /**
   * Zwraca ścieżkę do lokalnej ikony SVG dla podanego kodu pogody OpenWeatherMap.
   *
   * @param {string | null | undefined} iconCode Kod ikony OpenWeatherMap.
   * @returns {string} Ścieżka do pliku SVG w `assets/icons/`.
   */
  public transform(iconCode?: string | null): string {
    if (!iconCode) {
      return 'assets/icons/weather.svg';
    }

    const code = iconCode.slice(0, 2);
    const isNight = iconCode.endsWith('n');

    switch (code) {
      case '01':
        return isNight ? 'assets/icons/weather_moon.svg' : 'assets/icons/weather_sun.svg';
      case '02':
        return isNight ? 'assets/icons/cloud_moon.svg' : 'assets/icons/cloud_sun.svg';
      case '03':
        return 'assets/icons/cloud.svg';
      case '04':
        return 'assets/icons/cloudy.svg';
      case '09':
        return 'assets/icons/drizzle.svg';
      case '10':
        return isNight ? 'assets/icons/cloud_moon_rain.svg' : 'assets/icons/cloud_sun_rain.svg';
      case '11':
        return 'assets/icons/thunderstorm.svg';
      case '13':
        return 'assets/icons/snow.svg';
      case '50':
        return 'assets/icons/mist.svg';
      default:
        return 'assets/icons/weather.svg';
    }
  }
}

import { Pipe, PipeTransform, inject } from '@angular/core';
import { AirUnitsFormatService } from '@features/settings/services/air-units-format/air-units-format.service';
import { AirFormatMetric } from '@features/settings/models/settings.models';

/**
 * Pipe formatujący i przeliczający wartości parametrów powietrza
 * na aktualnie wybraną jednostkę użytkownika (°C/°F, hPa/mmHg, %/g/m³).
 */
@Pipe({
  name: 'airFormat',
  standalone: true,
  pure: false,
})
export class AirFormatPipe implements PipeTransform {
  /** Serwis formatujący jednostki parametrów powietrza. */
  private readonly airUnitsFormatService = inject(AirUnitsFormatService);

  /**
   * Przekształca wartość pomiaru z jednostki bazowej API na aktualną jednostkę użytkownika.
   *
   * @param {number | null | undefined} value Wartość pomiaru (°C, hPa lub %).
   * @param {AirFormatMetric} metric Typ parametru powietrza (`'temperature' | 'pressure' | 'humidity'`).
   * @param {boolean} [withUnit=true] Czy dokleić symbol jednostki do wyniku.
   * @param {number | null} [tempC] Opcjonalna temperatura w °C wymagana dla wilgotności w g/m³.
   * @returns {string} Sformatowana wartość tekstowa lub `'--'`.
   */
  public transform(
    value: number | null | undefined,
    metric: AirFormatMetric,
    withUnit = true,
    tempC?: number | null,
  ): string {
    return this.airUnitsFormatService.formatAirString(metric, value, withUnit, tempC);
  }
}

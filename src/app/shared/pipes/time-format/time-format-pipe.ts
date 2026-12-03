import { Pipe, PipeTransform, inject } from '@angular/core';
import { TimeUnitsFormatService } from '@features/settings/services/time-units-format/time-units-format.service';

/**
 * Pipe formatujący czas na format 12-godzinny lub 24-godzinny
 * zgodnie z aktualnym ustawieniem użytkownika w `TimeUnitsFormatService`.
 */
@Pipe({
  name: 'timeFormat',
  standalone: true,
  pure: false,
})
export class TimeFormatPipe implements PipeTransform {
  /** Serwis obsługujący format czasu (12h/24h). */
  private readonly timeFormatService = inject(TimeUnitsFormatService);

  /**
   * Formatuje ciąg czasu `"HH:mm"` (lub pełny timestamp `"YYYY-MM-DD HH:mm:ss"` przy `extractTimeFromDateTime = true`).
   *
   * @param {string | null | undefined} value Ciąg czasu lub daty-czasu do sformatowania.
   * @param {boolean} [extractTimeFromDateTime=false] Czy wyciągnąć fragment `HH:mm` ze znaków `11..16` pełnej daty.
   * @returns {string} Sformatowany czas (np. `'15:00'` lub `'3:00 PM'`).
   */
  public transform(value: string | null | undefined, extractTimeFromDateTime = false): string {
    if (!value) {
      return '';
    }

    const timePart = extractTimeFromDateTime ? value.slice(11, 16) : value;
    return this.timeFormatService.formatTimeString(timePart);
  }
}

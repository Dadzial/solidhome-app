import { Component, inject, computed } from '@angular/core';
import { SvgIconComponent } from 'angular-svg-icon';
import { TranslateModule } from '@ngx-translate/core';
import { AirDataReadService } from '@features/air/services/air-data-read/air-data-read.service';
import { AirUnitsFormatService } from '@features/settings/services/air-units-format/air-units-format.service';
import { AirFormatPipe } from '@shared/pipes/air-format/air-format.pipe';

/**
 * Komponent wyświetlający bieżące ciśnienie atmosferyczne w aplikacji.
 *
 * ### Zasady działania:
 * - Pobiera bieżące ciśnienie z serwisu `AirDataReadService`.
 * - Oblicza status ciśnienia na podstawie zakresów wartości.
 * - Wyświetla odpowiedni komunikat w zależności od statusu ciśnienia.
 */
@Component({
  selector: 'app-pressure-display',
  imports: [SvgIconComponent, TranslateModule, AirFormatPipe],
  standalone: true,
  templateUrl: './pressure-display.component.html',
  styles: ``,
})
export class PressureDisplayComponent {
  /** Serwis do pobierania danych o jakości powietrza. */
  public readonly airDataService = inject(AirDataReadService);

  /** Serwis formatujący jednostki parametrów powietrza. */
  public readonly airUnitsFormatService = inject(AirUnitsFormatService);

  /**
   * Dynamiczny status ciśnienia atmosferycznego:
   * - 1005 hPa - 1020 hPa: W normie (normal)
   * - poniżej 1005 hPa: Niskie (niż) (low)
   * - powyżej 1020 hPa: Wysokie (wyż) (high)
   * @type {computed}
   */
  public readonly pressureStatusKey = computed<string>(() => {
    const press = this.airDataService.pressure();
    if (press === null) {
      return 'pressureDisplay.normal';
    }
    if (press >= 1005 && press <= 1020) {
      return 'pressureDisplay.normal';
    }
    if (press < 1005) {
      return 'pressureDisplay.low';
    }
    return 'pressureDisplay.high';
  });
}

import { Component, OnInit, inject, computed } from '@angular/core';
import { NavbarComponent } from '@shared/components/navbar/navbar.component';
import { FooterComponent } from '@shared/components/footer/footer.component';
import { TemperatureDisplayComponent } from '@features/air/components/temperature-display/temperature-display.component';
import { PressureDisplayComponent } from '@features/air/components/pressure-display/pressure-display.component';
import { HumidityDisplayComponent } from '@features/air/components/humidity-display/humidity-display.component';
import { OutsideDataComponent } from '@features/air/components/outside-data/outside-data.component';
import { AirChartsComponent } from '@features/air/components/air-charts/air-charts.component';
import { AirDataReadService } from '@features/air/services/air-data-read/air-data-read.service';
import { AirHistoryService } from '@features/air/services/air-history/air-history.service';
import { OutsideDataReadService } from '@features/air/services/outside-data-read/outside-data-read.service';
import { TranslateModule } from '@ngx-translate/core';
import { ErrorOverlayComponent } from '@shared/components/error-overlay/error-overlay.component';

/**
 * Komponent strony monitorowania jakości powietrza w systemie SolidHome.
 *
 * Wyświetla pełnoekranowy widok z nawigacją oraz kafelkami bieżących odczytów z czujnika,
 * wykresami historii pomiarów i danymi o pogodzie zewnętrznej.
 *
 * ### Zasady działania:
 * - W przypadku globalnej awarii (gdy wszystkie 3 moduły zgłoszą błąd), wyświetla pojedynczą
 *   nakładkę błędu na poziomie całej siatki strony i ukrywa lokalne nakładki na kafelkach.
 * - Umożliwia ponowienie zapytań dla wszystkich modułów naraz jednym przyciskiem.
 */
@Component({
  selector: 'app-air',
  imports: [
    NavbarComponent,
    FooterComponent,
    TranslateModule,
    TemperatureDisplayComponent,
    PressureDisplayComponent,
    HumidityDisplayComponent,
    OutsideDataComponent,
    AirChartsComponent,
    ErrorOverlayComponent,
  ],
  standalone: true,
  templateUrl: './air-page.component.html',
  styles: ``,
})
export class AirPageComponent implements OnInit {
  /** Serwis do pobierania danych o jakości powietrza. */
  public readonly airDataService = inject(AirDataReadService);

  /** Serwis do pobierania i zarządzania historią pomiarów powietrza. */
  public readonly airHistoryService = inject(AirHistoryService);

  /** Serwis do pobierania danych o pogodzie zewnętrznej i prognozie. */
  public readonly outsideDataService = inject(OutsideDataReadService);

  /**
   * Sygnał obliczeniowy weryfikujący, czy wszystkie 3 moduły uległy awarii (np. całkowity brak połączenia z serwerem).
   * @type {computed}
   */
  public readonly allFailed = computed(
    () =>
      this.airDataService.errorMessage() !== null &&
      this.airHistoryService.errorMessage() !== null &&
      this.outsideDataService.errorMessage() !== null,
  );

  /**
   * Klucz translacji błędu dla globalnej nakładki poziomu strony.
   * @type {computed}
   */
  public readonly globalErrorMessage = computed(
    () =>
      this.airDataService.errorMessage() ??
      this.airHistoryService.errorMessage() ??
      this.outsideDataService.errorMessage() ??
      'apiErrors.server',
  );

  /**
   * Inicjalizuje komponent i aktywuje pobranie danych startowych.
   *
   * @returns {void}
   */
  public ngOnInit(): void {
    this.airDataService.loadCurrentAir();
  }

  /**
   * Ponawia próbę pobrania bieżących danych jakości powietrza po wystąpieniu błędu.
   *
   * @returns {void}
   */
  public onRetry(): void {
    this.airDataService.loadCurrentAir();
  }

  /**
   * Ponawia pobranie danych we wszystkich modułach jakości powietrza jednocześnie.
   *
   * @returns {void}
   */
  public retryAll(): void {
    this.airDataService.loadCurrentAir();
    this.airHistoryService.loadAirHistory();
    this.outsideDataService.loadOutsideData();
  }
}

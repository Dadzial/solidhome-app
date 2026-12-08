import { Component, computed, inject } from '@angular/core';
import { NavbarComponent } from '@shared/components/navbar/navbar.component';
import { FooterComponent } from '@shared/components/footer/footer.component';
import { TranslatePipe } from '@ngx-translate/core';
import { ErrorOverlayComponent } from '@shared/components/error-overlay/error-overlay.component';
import { EntrancesWidgetComponent } from '@features/entrances/components/entrances-widget/entrances-widget.component';
import { EntrancesScheduleComponent } from '@features/entrances/components/entrances-schedule/entrances-schedule.component';
import { EntrancesHistoryComponent } from '@features/entrances/components/entrances-history/entrances-history.component';
import { EntrancesControlService } from '@features/entrances/services/entrances-control/entrances-control.service';
import { EntrancesScheduleService } from '@features/entrances/services/entrances-schedule/entrances-schedule.service';
import { EntrancesHistoryService } from '@features/entrances/services/entrances-history/entrances-history.service';

/**
 * Komponent strony sterowania bramami i drzwiami na posesji.
 *
 * ### Zasady działania:
 * - W przypadku globalnej awarii (gdy wszystkie 3 moduły zgłoszą błąd), wyświetla pojedynczą
 *   nakładkę błędu na poziomie całej siatki strony i ukrywa lokalne nakładki na kafelkach.
 * - Umożliwia ponowienie zapytań dla wszystkich modułów naraz jednym przyciskiem.
 */
@Component({
  selector: 'app-gates',
  imports: [
    NavbarComponent,
    FooterComponent,
    TranslatePipe,
    ErrorOverlayComponent,
    EntrancesWidgetComponent,
    EntrancesScheduleComponent,
    EntrancesHistoryComponent,
  ],
  standalone: true,
  templateUrl: './gates-page.component.html',
  styles: ``,
})
export class GatesPageComponent {
  /** Serwis sterowania wejściami */
  public readonly entrancesControlService = inject(EntrancesControlService);

  /** Serwis harmonogramu wejść */
  public readonly entrancesScheduleService = inject(EntrancesScheduleService);

  /** Serwis historii wejść */
  public readonly entrancesHistoryService = inject(EntrancesHistoryService);

  /**
   * Sygnał obliczeniowy weryfikujący, czy wszystkie 3 komponenty uległy awarii (np. całkowity brak połączenia z serwerem).
   */
  public readonly allFailed = computed(
    () =>
      this.entrancesControlService.errorMessage() !== null &&
      this.entrancesScheduleService.errorMessage() !== null &&
      this.entrancesHistoryService.errorMessage() !== null,
  );

  /**
   * Klucz translacji błędu dla globalnej nakładki poziomu strony.
   */
  public readonly globalErrorMessage = computed(
    () =>
      this.entrancesControlService.errorMessage() ??
      this.entrancesScheduleService.errorMessage() ??
      this.entrancesHistoryService.errorMessage() ??
      'apiErrors.server',
  );

  /**
   * Ponawia pobranie danych we wszystkich modułach wejść jednocześnie.
   *
   * @returns {void}
   */
  public retryAll(): void {
    this.entrancesControlService.loadEntrances();
    this.entrancesScheduleService.loadRules();
    this.entrancesHistoryService.loadHistory(30);
  }
}

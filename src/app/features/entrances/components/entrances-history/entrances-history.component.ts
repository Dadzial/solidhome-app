import { NgClass } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { EntrancesHistoryService } from '@features/entrances/services/entrances-history/entrances-history.service';
import { TimeUnitsFormatService } from '@features/settings/services/time-units-format/time-units-format.service';
import { TranslatePipe } from '@ngx-translate/core';
import { TimeFormatPipe } from '@shared/pipes/time-format/time-format-pipe';
import { SvgIconComponent } from 'angular-svg-icon';

/**
 * Komponent wyświetlający historię zdarzeń otwierania i zamykania wejść (bram i drzwi).
 *
 * ### Zasady działania:
 * - Pobiera ostatnie wpisy historii z API przy inicjalizacji (`ngOnInit`) przez `EntrancesHistoryService`.
 * - Udostępnia sygnał `history` bezpośrednio dla szablonu HTML.
 * - Umożliwia wyczyszczenie całej historii zdarzeń za pomocą `clearHistory()`.
 */
@Component({
  selector: 'app-entrances-history',
  imports: [SvgIconComponent, TranslatePipe, NgClass, TimeFormatPipe],
  standalone: true,
  templateUrl: './entrances-history.component.html',
  styles: ``,
})
export class EntrancesHistoryComponent implements OnInit {
  /** Serwis obsługujący pobieranie i resetowanie historii zmian wejść. */
  public entrancesHistoryService = inject(EntrancesHistoryService);

  /** Serwis obsługujący format czasu w aplikacji. */
  public readonly timeFormatService = inject(TimeUnitsFormatService);

  /** Sygnał przechowujący przetworzone wpisy historii wejść do wyświetlenia w widoku. */
  public readonly history = this.entrancesHistoryService.history;

  /**
   * Inicjalizuje komponent — pobiera historię zdarzeń wejść z API.
   *
   * @returns {void}
   */
  public ngOnInit(): void {
    this.loadHistory();
  }

  /**
   * Pobiera historię zmian wejść z API za pośrednictwem `EntrancesHistoryService`.
   *
   * @returns {void}
   */
  public loadHistory(): void {
    this.entrancesHistoryService.loadHistory(30);
  }

  /**
   * Usuwa całą historię zmian wejść za pośrednictwem `EntrancesHistoryService`.
   *
   * @returns {void}
   */
  public clearHistory(): void {
    this.entrancesHistoryService.clearHistory();
  }
}

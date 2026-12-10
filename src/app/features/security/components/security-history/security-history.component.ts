import { NgClass } from '@angular/common';
import { Component, inject, input, OnInit } from '@angular/core';
import { SecurityHistoryService } from '@features/security/services/security-history/security-history.service';
import { TimeUnitsFormatService } from '@features/settings/services/time-units-format/time-units-format.service';
import { TranslatePipe } from '@ngx-translate/core';
import { ErrorOverlayComponent } from '@shared/components/error-overlay/error-overlay.component';
import { TimeFormatPipe } from '@shared/pipes/time-format/time-format-pipe';
import { SvgIconComponent } from 'angular-svg-icon';

/**
 * Komponent wyświetlający historię zdarzeń systemu bezpieczeństwa.
 *
 * ### Zasady działania:
 * - Pobiera ostatnie wpisy historii z API przy inicjalizacji (`ngOnInit`) przez `SecurityHistoryService`.
 * - Udostępnia sygnał `history` bezpośrednio dla szablonu HTML.
 * - Umożliwia wyczyszczenie całej historii zdarzeń za pomocą `clearHistory()`.
 */
@Component({
  selector: 'app-security-history',
  imports: [SvgIconComponent, TranslatePipe, NgClass, TimeFormatPipe, ErrorOverlayComponent],
  standalone: true,
  templateUrl: './security-history.component.html',
  styles: ``,
})
export class SecurityHistoryComponent implements OnInit {
  /** Serwis obsługujący pobieranie i resetowanie historii zdarzeń bezpieczeństwa. */
  public securityHistoryService = inject(SecurityHistoryService);

  /** Serwis obsługujący format czasu w aplikacji. */
  public readonly timeFormatService = inject(TimeUnitsFormatService);

  /** Sygnał przechowujący przetworzone wpisy historii bezpieczeństwa. */
  public readonly history = this.securityHistoryService.history;

  /** Klucz błędu translacji i18n otrzymany z serwisu historii bezpieczeństwa. */
  public readonly errorMessage = this.securityHistoryService.errorMessage;

  /** Flaga wymuszająca ukrycie lokalnej nakładki błędu. */
  public hideError = input<boolean>(false);

  /**
   * Inicjalizuje komponent — pobiera historię zdarzeń bezpieczeństwa z API.
   *
   * @returns {void}
   */
  public ngOnInit(): void {
    this.loadHistory();
  }

  /**
   * Pobiera historię zdarzeń bezpieczeństwa z API za pośrednictwem `SecurityHistoryService`.
   *
   * @returns {void}
   */
  public loadHistory(): void {
    this.securityHistoryService.loadHistory(30);
  }

  /**
   * Usuwa całą historię zdarzeń bezpieczeństwa za pośrednictwem `SecurityHistoryService`.
   *
   * @returns {void}
   */
  public clearHistory(): void {
    this.securityHistoryService.clearHistory();
  }

  /**
   * Ponawia pobranie historii zdarzeń bezpieczeństwa po wystąpieniu błędu.
   *
   * @returns {void}
   */
  public onRetry(): void {
    this.loadHistory();
  }
}

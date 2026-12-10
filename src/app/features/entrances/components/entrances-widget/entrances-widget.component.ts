import { Component, inject, input, OnInit, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { SvgIconComponent } from 'angular-svg-icon';
import { NgClass } from '@angular/common';
import { ErrorOverlayComponent } from '@shared/components/error-overlay/error-overlay.component';
import { Entrance } from '@features/entrances/models/entrances.models';
import { EntrancesControlService } from '@features/entrances/services/entrances-control/entrances-control.service';

/**
 * Komponent widgetu sterowania wejściami (bramami i drzwiami).
 *
 * Wyświetla listę dostępnych wejść z ich aktualnym stanem (otwarte/zamknięte)
 * oraz umożliwia przełączanie każdego z nich.
 *
 * ### Zasady działania:
 * - Deleguje zarządzanie stanem i komunikację z API do serwisu `EntrancesControlService`.
 * - Przy inicjalizacji (`ngOnInit`) wywołuje pobranie aktualnego stanu wejść.
 * - Udostępnia sygnały serwisu bezpośrednio dla szablonu HTML (`entrances`, `errorMessage`, `isBoardOnline`).
 */
@Component({
  selector: 'app-entrances-widget',
  imports: [TranslatePipe, SvgIconComponent, NgClass, ErrorOverlayComponent],
  standalone: true,
  templateUrl: './entrances-widget.component.html',
  styles: ``,
})
export class EntrancesWidgetComponent implements OnInit {
  /** Serwis odpowiedzialny za sterowanie wejściami (bramami i drzwiami) w systemie. */
  public entrancesControlService = inject(EntrancesControlService);

  /**
   * Klucz i18n tytułu widgetu wyświetlanego w nagłówku.
   */
  public titleKey = input<string>('entrances.widget.title');

  /**
   * Flaga wymuszająca ukrycie lokalnej nakładki błędu (np. gdy aktywna jest globalna nakładka strony).
   */
  public hideError = input<boolean>(false);

  /** Sygnał przechowujący listę wejść/wyjść. */
  public readonly entrances = this.entrancesControlService.entrances;

  /** Sygnał określający dostępność fizycznej płytki sterownika. */
  public readonly isBoardOnline = this.entrancesControlService.hardwareStatusService.isBoardOnline;

  /** Klucz błędu translacji i18n otrzymany z serwisu wejść/wyjść. */
  public readonly errorMessage = this.entrancesControlService.errorMessage;

  /**
   * Flaga opóźniająca włączenie animacji CSS przełącznika, aby uniknąć ruchu przy pierwszym renderze widoku.
   */
  public isLoaded = signal(false);

  /**
   * Inicjalizuje komponent — pobiera aktualny stan wejść z API za pośrednictwem serwisu.
   *
   * @returns {void}
   */
  public ngOnInit(): void {
    this.entrancesControlService.loadEntrances();
    setTimeout(() => {
      this.isLoaded.set(true);
    }, 50);
  }

  /**
   * Przełącza stan pojedynczego wejścia za pośrednictwem `EntrancesControlService`.
   *
   * @param {string} id Identyfikator wejścia do przełączenia (np. `'garage_gate'`).
   * @returns {void}
   */
  public toggleEntrance(id: string): void {
    if (!this.isBoardOnline()) {
      return;
    }
    this.entrancesControlService.toggleEntrance(id);
  }

  /**
   * Ponawia pobranie stanu wejść po wystąpieniu błędu.
   *
   * @returns {void}
   */
  public onRetry(): void {
    this.entrancesControlService.loadEntrances();
  }

  /**
   * Zwraca ścieżkę ikony SVG odpowiednią dla typu wejścia (drzwi lub brama).
   *
   * @param {Entrance} entrance Model wejścia.
   * @returns {string} Ścieżka do pliku ikony SVG.
   */
  public getEntranceIcon(entrance: Entrance): string {
    if (entrance.type === 'door' || entrance.id.includes('door')) {
      return 'assets/icons/door.svg';
    }
    return 'assets/icons/garage_gate.svg';
  }
}

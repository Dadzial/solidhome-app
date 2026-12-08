import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { ENTRANCES_NAMES_TRANSLATIONS } from '@features/entrances/services/entrances-control/entrances-control.service';
import { EntrancesScheduleService } from '@features/entrances/services/entrances-schedule/entrances-schedule.service';
import { TimeUnitsFormatService } from '@features/settings/services/time-units-format/time-units-format.service';
import { TranslatePipe } from '@ngx-translate/core';
import { ErrorOverlayComponent } from '@shared/components/error-overlay/error-overlay.component';
import { TimeFormatPipe } from '@shared/pipes/time-format/time-format-pipe';
import { SvgIconComponent } from 'angular-svg-icon';

/**
 * Komponent zarządzania harmonogramem wejść (bram i drzwi) w systemie SolidHome.
 *
 * Umożliwia przeglądanie zdefiniowanych reguł czasowych, dodawanie nowych reguł z wyborem
 * nazwy, dni tygodnia, przedziału godzinowego (suwak podwójny) i przypisanych wejść,
 * a także włączanie/wyłączanie oraz usuwanie istniejących reguł.
 *
 * ### Zasady działania:
 * - Pobiera listę reguł z API za pośrednictwem `EntrancesScheduleService` w cyklu życia `ngOnInit`.
 * - Udostępnia sygnały stanu (`schedule`, `errorMessage`, `empty`) bezpośrednio do szablonu HTML.
 * - Formularz dodawania reguły (`enableAddSchedule`) waliduje obecność nazwy, dni tygodnia i wejść (`canSave`).
 * - Przekazuje akcje użytkownika z widoku do odpowiednich metod serwisu.
 */
@Component({
  selector: 'app-entrances-schedule',
  imports: [TranslatePipe, SvgIconComponent, ErrorOverlayComponent, TimeFormatPipe],
  standalone: true,
  templateUrl: './entrances-schedule.component.html',
  styles: ``,
})
export class EntrancesScheduleComponent implements OnInit {
  /** Serwis zarządzający regułami harmonogramu wejść w systemie. */
  public entrancesScheduleService = inject(EntrancesScheduleService);

  /** Serwis obsługujący format czasu w aplikacji. */
  public timeFormatService = inject(TimeUnitsFormatService);

  /** Sygnał określający dostępność fizycznej płytki sterownika. */
  public readonly isBoardOnline = this.entrancesScheduleService.hardwareStatusService.isBoardOnline;

  /** Klucz błędu translacji i18n otrzymany z serwisu harmonogramu. */
  public readonly errorMessage = this.entrancesScheduleService.errorMessage;

  /**
   * Flaga wymuszająca ukrycie lokalnej nakładki błędu (np. gdy aktywna jest globalna nakładka strony).
   */
  public hideError = input<boolean>(false);

  /** Sygnał przechowujący listę reguł harmonogramu do wyświetlenia w widoku. */
  public readonly schedule = this.entrancesScheduleService.schedule;

  /**
   * Sygnał obliczeniowy informujący, czy lista reguł harmonogramu jest pusta.
   */
  public readonly empty = this.entrancesScheduleService.empty;

  /**
   * Flaga sterująca widocznością formularza dodawania nowej reguły.
   */
  public enableAddSchedule = signal(false);

  /**
   * Sygnał przechowujący wprowadzoną nazwę nowej reguły w formularzu.
   */
  public ruleName = signal('');

  /**
   * Sygnał przechowujący indeksy wybranych dni tygodnia (0 = poniedziałek, ..., 6 = niedziela).
   */
  public selectedDays = signal<number[]>([]);

  /**
   * Sygnał przechowujący listę wybranych wejść dla nowej reguły.
   */
  public selectedEntrances = signal<string[]>(
    Object.keys(ENTRANCES_NAMES_TRANSLATIONS).slice(0, 1),
  );

  /**
   * Godzina otwarcia w formacie dziesiętnym (0-24, krok 0.25h).
   */
  public start = signal(7);

  /**
   * Godzina zamknięcia w formacie dziesiętnym (0-24, krok 0.25h).
   */
  public end = signal(8);

  /**
   * Sygnał obliczeniowy sprawdzający, czy formularz nowej reguły spełnia minimalne kryteria zapisu
   * (niepusta nazwa, co najmniej jeden wybrany dzień tygodnia oraz co najmniej jedno wejście).
   */
  public canSave = computed(
    () =>
      this.ruleName().trim().length > 0 &&
      this.selectedDays().length > 0 &&
      this.selectedEntrances().length > 0,
  );

  /**
   * Sygnał obliczeniowy formatujący łączny czas trwania reguły (np. '1h' lub '1h 30m').
   */
  public duration = computed(() => {
    const d =
      this.end() >= this.start() ? this.end() - this.start() : 24 - this.start() + this.end();
    const h = Math.floor(d);
    const m = Math.round((d % 1) * 60);
    return m ? `${h}h ${m}m` : `${h}h`;
  });

  /**
   * Klucze translacji i18n dla poszczególnych dni tygodnia w siatce wyboru.
   */
  public readonly weekDayKeys = [
    'common.weekdays.mon',
    'common.weekdays.tue',
    'common.weekdays.wed',
    'common.weekdays.thu',
    'common.weekdays.fri',
    'common.weekdays.sat',
    'common.weekdays.sun',
  ] as const;

  /**
   * Słownik mapujący identyfikatory wejść na klucze translacji i18n.
   */
  public readonly entranceTranslations: Record<string, string | undefined> =
    ENTRANCES_NAMES_TRANSLATIONS;

  /**
   * Dostępne opcje wyboru wejść z kluczami translacji i18n.
   */
  public readonly entranceOptions = Object.entries(ENTRANCES_NAMES_TRANSLATIONS).map(
    ([value, labelKey]) => ({
      value,
      labelKey,
    }),
  );

  /**
   * Inicjalizuje komponent i pobiera listę reguł harmonogramu z backendu.
   *
   * @returns {void}
   */
  public ngOnInit(): void {
    this.entrancesScheduleService.loadRules();
  }

  /**
   * Formatuje wartość liczbową godziny (np. 18.5) do ciągu tekstowego "HH:MM" (np. "18:30").
   *
   * @param {number} val Wartość godziny w systemie dziesiętnym.
   * @returns {string} Sformatowana godzina w formacie "HH:MM".
   */
  public format(val: number): string {
    const h = Math.floor(val).toString().padStart(2, '0');
    const m = Math.round((val % 1) * 60)
      .toString()
      .padStart(2, '0');
    return `${h}:${m}`;
  }

  /**
   * Przełącza widoczność formularza dodawania nowej reguły. W przypadku zamknięcia czyści formularz.
   *
   * @returns {void}
   */
  public toggleAddSchedule(): void {
    const nextState = !this.enableAddSchedule();
    if (!nextState) {
      this.resetForm();
    }
    this.enableAddSchedule.set(nextState);
  }

  /**
   * Przełącza zaznaczenie pojedynczego dnia tygodnia w siatce wyboru dni.
   *
   * @param {number} index Indeks dnia tygodnia (0-6).
   * @returns {void}
   */
  public toggleDay(index: number): void {
    this.selectedDays.update((days) =>
      days.includes(index) ? days.filter((d) => d !== index) : [...days, index],
    );
  }

  /**
   * Sprawdza, czy dany dzień tygodnia jest obecnie zaznaczony.
   *
   * @param {number} index Indeks dnia tygodnia (0-6).
   * @returns {boolean} `true`, jeśli dzień jest zaznaczony.
   */
  public isDaySelected(index: number): boolean {
    return this.selectedDays().includes(index);
  }

  /**
   * Przełącza wybór wejścia w formularzu reguły, dbając o pozostawienie co najmniej jednego zaznaczonego wejścia.
   *
   * @param {string} entranceValue Identyfikator wejścia (np. `'garage_gate'`).
   * @returns {void}
   */
  public toggleEntrance(entranceValue: string): void {
    this.selectedEntrances.update((entrances) => {
      if (entrances.includes(entranceValue)) {
        return entrances.length > 1 ? entrances.filter((e) => e !== entranceValue) : entrances;
      }
      return [...entrances, entranceValue];
    });
  }

  /**
   * Sprawdza, czy dane wejście jest zaznaczone w formularzu reguły.
   *
   * @param {string} entranceValue Identyfikator wejścia.
   * @returns {boolean} `true`, jeśli wejście jest zaznaczone.
   */
  public isEntranceSelected(entranceValue: string): boolean {
    return this.selectedEntrances().includes(entranceValue);
  }

  /**
   * Zapisuje nową regułę w API na podstawie wprowadzonych danych formularza.
   * Po sukcesie czyści formularz i ukrywa widok dodawania.
   *
   * @returns {void}
   */
  public saveRule(): void {
    if (!this.canSave()) {
      return;
    }

    this.entrancesScheduleService
      .createRule({
        name: this.ruleName().trim(),
        days: this.selectedDays(),
        startTime: this.format(this.start()),
        endTime: this.format(this.end()),
        entrances: this.selectedEntrances(),
      })
      .subscribe({
        next: () => {
          this.resetForm();
          this.enableAddSchedule.set(false);
        },
        error: (err) => {
          console.error('Failed to save entrance rule', err);
        },
      });
  }

  /**
   * Resetuje wartości pól formularza dodawania nowej reguły do wartości początkowych.
   *
   * @returns {void}
   */
  public resetForm(): void {
    this.ruleName.set('');
    this.selectedDays.set([]);
    this.selectedEntrances.set(Object.keys(ENTRANCES_NAMES_TRANSLATIONS).slice(0, 1));
    this.start.set(7);
    this.end.set(8);
  }

  /**
   * Przełącza stan aktywności (`active`) wybranej reguły harmonogramu w API.
   * Blokowane, gdy płytka sterownika jest offline.
   *
   * @param {string} id Identyfikator reguły.
   * @param {boolean} [active] Opcjonalny docelowy stan aktywności.
   * @returns {void}
   */
  public toggleRuleActive(id: string, active?: boolean): void {
    if (!this.isBoardOnline()) {
      return;
    }
    this.entrancesScheduleService.toggleRuleActive(id, active);
  }

  /**
   * Usuwa wybraną regułę harmonogramu za pośrednictwem serwisu.
   *
   * @param {string} id Identyfikator reguły do usunięcia.
   * @returns {void}
   */
  public deleteRule(id: string): void {
    this.entrancesScheduleService.deleteRule(id);
  }

  /**
   * Ponawia pobranie reguł harmonogramu po wystąpieniu błędu.
   *
   * @returns {void}
   */
  public onRetry(): void {
    this.entrancesScheduleService.loadRules();
  }
}

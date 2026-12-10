import { Component, computed, inject } from '@angular/core';
import { NavbarComponent } from '@shared/components/navbar/navbar.component';
import { FooterComponent } from '@shared/components/footer/footer.component';
import { TranslatePipe } from '@ngx-translate/core';
import { ErrorOverlayComponent } from '@shared/components/error-overlay/error-overlay.component';
import { SecurityWidgetComponent } from '@features/security/components/security-widget/security-widget.component';
import { SecurityScheduleComponent } from '@features/security/components/security-schedule/security-schedule.component';
import { SecurityHistoryComponent } from '@features/security/components/security-history/security-history.component';
import { SecurityControlService } from '@features/security/services/security-control/security-control.service';
import { SecurityScheduleService } from '@features/security/services/security-schedule/security-schedule.service';
import { SecurityHistoryService } from '@features/security/services/security-history/security-history.service';

/**
 * Komponent strony zarządzania bezpieczeństwem domu.
 *
 * ### Zasady działania:
 * - W przypadku globalnej awarii (gdy wszystkie 3 moduły zgłoszą błąd), wyświetla pojedynczą
 *   nakładkę błędu na poziomie całej siatki strony i ukrywa lokalne nakładki na kafelkach.
 * - Umożliwia ponowienie zapytań dla wszystkich modułów naraz jednym przyciskiem (`retryAll()`).
 */
@Component({
  selector: 'app-security',
  imports: [
    NavbarComponent,
    FooterComponent,
    TranslatePipe,
    ErrorOverlayComponent,
    SecurityWidgetComponent,
    SecurityScheduleComponent,
    SecurityHistoryComponent,
  ],
  standalone: true,
  templateUrl: './security-page.component.html',
  styles: ``,
})
export class SecurityPageComponent {
  /** Serwis sterowania bezpieczeństwem */
  public readonly securityControlService = inject(SecurityControlService);

  /** Serwis harmonogramu bezpieczeństwa */
  public readonly securityScheduleService = inject(SecurityScheduleService);

  /** Serwis historii bezpieczeństwa */
  public readonly securityHistoryService = inject(SecurityHistoryService);

  /**
   * Sygnał obliczeniowy weryfikujący, czy wszystkie 3 moduły uległy awarii.
   */
  public readonly allFailed = computed(
    () =>
      this.securityControlService.errorMessage() !== null &&
      this.securityScheduleService.errorMessage() !== null &&
      this.securityHistoryService.errorMessage() !== null,
  );

  /**
   * Klucz translacji błędu dla globalnej nakładki poziomu strony.
   */
  public readonly globalErrorMessage = computed(
    () =>
      this.securityControlService.errorMessage() ??
      this.securityScheduleService.errorMessage() ??
      this.securityHistoryService.errorMessage() ??
      'apiErrors.server',
  );

  /**
   * Ponawia pobranie danych we wszystkich modułach bezpieczeństwa jednocześnie.
   *
   * @returns {void}
   */
  public retryAll(): void {
    this.securityControlService.loadSensors();
    this.securityScheduleService.loadRules();
    this.securityHistoryService.loadHistory(30);
  }
}

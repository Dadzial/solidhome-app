import { Component, input } from '@angular/core';
import { SvgIconComponent } from 'angular-svg-icon';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-security-widget',
  imports: [SvgIconComponent, TranslatePipe],
  standalone: true,
  templateUrl: './security-widget.component.html',
  styles: ``,
})
export class SecurityWidgetComponent {
  /** Klucz i18n tytułu widgetu wyświetlanego w nagłówku. */
  public titleKey = input<string>('security.widget.title');
}

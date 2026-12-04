import { Component, input } from '@angular/core';
import { SvgIconComponent } from 'angular-svg-icon';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-entrances-widget',
  imports: [TranslatePipe, SvgIconComponent],
  templateUrl: './entrances-widget.component.html',
  styles: ``,
})
export class EntrancesWidgetComponent {
  /**
   * Klucz i18n tytułu widgetu wyświetlanego w nagłówku.
   */
  public titleKey = input<string>('entrances.widget.title');
}

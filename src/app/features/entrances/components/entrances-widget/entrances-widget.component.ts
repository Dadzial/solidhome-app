import { Component } from '@angular/core';
import { SvgIconComponent } from 'angular-svg-icon';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-entrances-widget',
  imports: [TranslateModule, SvgIconComponent],
  templateUrl: './entrances-widget.component.html',
  styles: ``,
})
export class EntrancesWidgetComponent {}

import { Component } from '@angular/core';
import { SvgIconComponent } from 'angular-svg-icon';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-entrances-widget',
  imports: [TranslatePipe, SvgIconComponent],
  templateUrl: './entrances-widget.component.html',
  styles: ``,
})
export class EntrancesWidgetComponent {}

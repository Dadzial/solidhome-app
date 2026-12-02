import { Component } from '@angular/core';
import { SvgIconComponent } from 'angular-svg-icon';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-security-widget',
  imports: [SvgIconComponent, TranslatePipe],
  templateUrl: './security-widget.component.html',
  styles: ``,
})
export class SecurityWidgetComponent {}

import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'airFormatPipe',
  standalone: true
})
export class AirFormatPipe implements PipeTransform {
  transform(value: unknown, ...args: unknown[]): unknown {
    return null;
  }
}

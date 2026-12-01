import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'lpa',
  standalone: true
})
export class LpaPipe implements PipeTransform {
  transform(amount: number | null | undefined): string {
    if (amount == null || isNaN(amount)) return '—';
    return `₹${amount} LPA`;
  }
}

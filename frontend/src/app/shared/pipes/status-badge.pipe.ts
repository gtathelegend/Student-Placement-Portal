import { Pipe, PipeTransform } from '@angular/core';
import { ApplicationStatus } from '../../core/models';

@Pipe({
  name: 'statusBadge',
  standalone: true
})
export class StatusBadgePipe implements PipeTransform {
  transform(status: ApplicationStatus | string | null | undefined): string {
    switch (status) {
      case 'Applied':
        return 'badge-info';
      case 'Under Review':
        return 'badge-warning';
      case 'Shortlisted':
        return 'badge-purple';
      case 'Interview Scheduled':
        return 'badge-info';
      case 'Selected':
      case 'Placed':
      case 'placed':
        return 'badge-success';
      case 'Rejected':
        return 'badge-danger';
      default:
        return 'badge-slate';
    }
  }
}

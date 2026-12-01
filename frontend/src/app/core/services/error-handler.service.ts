import { ErrorHandler, Injectable, inject } from '@angular/core';
import { ToastService } from './toast.service';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private toast = inject(ToastService);

  handleError(error: unknown): void {
    console.error('Unhandled Application Error:', error);
    const message = error instanceof Error ? error.message : 'An unexpected error occurred';
    this.toast.error(message, 'System Error');
  }
}

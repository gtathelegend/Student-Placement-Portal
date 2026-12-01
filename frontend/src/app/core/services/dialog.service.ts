import { Injectable, signal } from '@angular/core';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDanger?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class DialogService {
  private currentDialogSignal = signal<ConfirmDialogData | null>(null);
  private resolveCallback?: (value: boolean) => void;

  readonly currentDialog = this.currentDialogSignal.asReadonly();

  confirm(data: ConfirmDialogData): Promise<boolean> {
    this.currentDialogSignal.set(data);
    return new Promise(resolve => {
      this.resolveCallback = resolve;
    });
  }

  handleConfirm(): void {
    this.currentDialogSignal.set(null);
    if (this.resolveCallback) {
      this.resolveCallback(true);
      this.resolveCallback = undefined;
    }
  }

  handleCancel(): void {
    this.currentDialogSignal.set(null);
    if (this.resolveCallback) {
      this.resolveCallback(false);
      this.resolveCallback = undefined;
    }
  }
}

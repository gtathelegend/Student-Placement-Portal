import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogService } from '../../../core/services/dialog.service';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (dialogService.currentDialog(); as dialog) {
      <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl shadow-modal w-full max-w-sm p-6 text-center animate-in fade-in zoom-in-95 duration-150">
          <div [ngClass]="dialog.isDanger ? 'bg-red-50 text-red-600' : 'bg-indigo-50 text-indigo-600'" 
               class="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
            @if (dialog.isDanger) {
              <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            } @else {
              <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
          </div>
          
          <h3 class="font-bold text-slate-900 text-base font-heading mb-1">{{ dialog.title }}</h3>
          <p class="text-sm text-slate-500 mb-5 leading-relaxed">{{ dialog.message }}</p>

          <div class="flex gap-2.5">
            <button 
              type="button"
              (click)="dialogService.handleCancel()"
              class="btn-secondary flex-1 justify-center py-2">
              {{ dialog.cancelText || 'Cancel' }}
            </button>
            <button 
              type="button"
              (click)="dialogService.handleConfirm()"
              [ngClass]="dialog.isDanger ? 'btn-danger' : 'btn-primary'"
              class="flex-1 justify-center py-2">
              {{ dialog.confirmText || 'Confirm' }}
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class ConfirmDialogComponent {
  dialogService = inject(DialogService);
}

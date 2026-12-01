import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      @for (toast of toastService.toasts(); track toast.id) {
        <div 
          class="pointer-events-auto bg-white rounded-xl border border-slate-200 shadow-modal p-3.5 flex items-start gap-3 animate-in fade-in slide-in-from-top-3 duration-200"
          [ngClass]="{
            'border-l-4 border-l-green-500': toast.type === 'success',
            'border-l-4 border-l-red-500': toast.type === 'error',
            'border-l-4 border-l-amber-500': toast.type === 'warning',
            'border-l-4 border-l-indigo-500': toast.type === 'info'
          }">
          
          <div class="flex-shrink-0 mt-0.5">
            @switch (toast.type) {
              @case ('success') {
                <span class="text-green-600 font-bold">✓</span>
              }
              @case ('error') {
                <span class="text-red-600 font-bold">✕</span>
              }
              @case ('warning') {
                <span class="text-amber-600 font-bold">!</span>
              }
              @default {
                <span class="text-indigo-600 font-bold">ℹ</span>
              }
            }
          </div>

          <div class="flex-1 min-w-0">
            @if (toast.title) {
              <p class="text-xs font-semibold text-slate-900 leading-tight">{{ toast.title }}</p>
            }
            <p class="text-xs text-slate-600 mt-0.5 leading-snug">{{ toast.message }}</p>
          </div>

          <button 
            type="button"
            (click)="toastService.dismiss(toast.id)"
            class="text-slate-400 hover:text-slate-600 transition-colors p-1">
            <span class="sr-only">Close</span>
            ✕
          </button>
        </div>
      }
    </div>
  `
})
export class ToastContainerComponent {
  toastService = inject(ToastService);
}

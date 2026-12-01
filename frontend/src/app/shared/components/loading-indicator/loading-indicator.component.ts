import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LoadingService } from '../../../core/services/loading.service';

@Component({
  selector: 'app-loading-indicator',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (loadingService.isLoading()) {
      <div class="fixed inset-0 z-50 bg-slate-900/20 backdrop-blur-[2px] flex items-center justify-center transition-all">
        <div class="bg-white rounded-2xl p-5 shadow-modal border border-slate-200 flex items-center gap-3">
          <svg class="animate-spin h-5 w-5 text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
          </svg>
          <span class="text-sm font-medium text-slate-700">Loading CampusConnect...</span>
        </div>
      </div>
    }
  `
})
export class LoadingIndicatorComponent {
  loadingService = inject(LoadingService);
}

import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="card p-5 flex items-start gap-4">
      <div [ngClass]="bg" class="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0">
        <ng-content select="[icon]"></ng-content>
      </div>
      <div>
        <p class="text-xs text-slate-500 font-medium">{{ title }}</p>
        <p class="text-2xl font-bold text-slate-900 font-heading mt-0.5">{{ value }}</p>
        <p class="text-xs text-slate-400 mt-1">{{ desc }}</p>
      </div>
    </div>
  `
})
export class StatCardComponent {
  @Input({ required: true }) title!: string;
  @Input({ required: true }) value!: string | number;
  @Input({ required: true }) desc!: string;
  @Input() bg = 'bg-indigo-50';
}

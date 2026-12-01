import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { InterviewsService } from './interviews.service';
import { Interview } from '../../../core/models';

@Component({
  selector: 'app-interviews',
  standalone: true,
  imports: [CommonModule, DatePipe, LucideAngularModule],
  template: `
    <div class="max-w-5xl mx-auto space-y-5 animate-in fade-in duration-200">
      <!-- Header -->
      <div class="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 class="page-title">My Interviews</h2>
          <p class="text-slate-500 text-sm mt-1">Manage and track all your scheduled technical and HR interview rounds.</p>
        </div>
        <div class="flex items-center bg-slate-100 rounded-lg p-1 gap-1">
          <button
            type="button"
            (click)="interviewsService.setView('list')"
            class="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors"
            [ngClass]="view() === 'list' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'">
            <lucide-icon name="list" [size]="13"></lucide-icon>
            <span>List</span>
          </button>
          <button
            type="button"
            (click)="interviewsService.setView('calendar')"
            class="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors"
            [ngClass]="view() === 'calendar' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'">
            <lucide-icon name="calendar" [size]="13"></lucide-icon>
            <span>Calendar</span>
          </button>
        </div>
      </div>

      <!-- Stats -->
      <div class="grid grid-cols-3 gap-3">
        <div class="card p-4 text-center">
          <p class="text-2xl font-bold font-heading text-slate-900">{{ myInterviews().length }}</p>
          <p class="text-xs text-slate-500 mt-1">Total</p>
        </div>
        <div class="card p-4 text-center">
          <p class="text-2xl font-bold font-heading text-indigo-600">{{ upcoming().length }}</p>
          <p class="text-xs text-slate-500 mt-1">Upcoming</p>
        </div>
        <div class="card p-4 text-center">
          <p class="text-2xl font-bold font-heading text-green-600">{{ completed().length }}</p>
          <p class="text-xs text-slate-500 mt-1">Completed</p>
        </div>
      </div>

      @if (interviewsService.loading()) {
        <div class="card p-12 text-center space-y-3">
          <lucide-icon name="loader" [size]="28" class="animate-spin text-indigo-600 mx-auto"></lucide-icon>
          <p class="text-sm text-slate-500">Loading your interviews...</p>
        </div>
      } @else if (interviewsService.error()) {
        <div class="card p-8 text-center space-y-3 border-red-200 bg-red-50/40">
          <lucide-icon name="alert-circle" [size]="28" class="text-red-500 mx-auto"></lucide-icon>
          <p class="text-sm font-medium text-red-700">{{ interviewsService.error() }}</p>
          <button type="button" (click)="reload()" class="btn-primary text-xs py-1.5 px-4">
            Retry
          </button>
        </div>
      } @else if (view() === 'list') {
        <!-- List View -->

        <!-- Upcoming Interviews Section -->
        @if (upcoming().length > 0) {
          <section>
            <h3 class="font-semibold text-slate-700 text-sm mb-3 flex items-center gap-2">
              <lucide-icon name="alert-circle" [size]="14" class="text-amber-500"></lucide-icon>
              <span>Upcoming Interviews ({{ upcoming().length }})</span>
            </h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              @for (interview of upcoming(); track interview.id) {
                <div
                  (click)="interviewsService.selectInterview(interview)"
                  class="card p-5 hover:shadow-card-hover transition-shadow cursor-pointer flex flex-col justify-between group">
                  <div>
                    <div class="flex items-start justify-between gap-3 mb-3">
                      <div class="flex items-start gap-3">
                        <div class="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center font-bold text-indigo-700 flex-shrink-0 text-sm">
                          {{ interview.companyName[0] }}
                        </div>
                        <div>
                          <p class="font-semibold text-slate-900 text-sm group-hover:text-indigo-600 transition-colors">{{ interview.companyName }}</p>
                          <p class="text-xs text-slate-500">{{ interview.jobTitle }}</p>
                        </div>
                      </div>
                      <span class="badge flex-shrink-0" [ngClass]="interviewsService.statusBadgeClass(interview.status)">
                        {{ interview.status }}
                      </span>
                    </div>

                    <p class="text-xs font-medium text-indigo-700 mb-2">{{ interview.round }}</p>

                    <div class="flex flex-wrap gap-3 text-xs text-slate-500">
                      <span class="flex items-center gap-1">
                        <lucide-icon name="calendar" [size]="11"></lucide-icon>
                        <span>{{ interview.date | date:'mediumDate' }}</span>
                      </span>
                      <span class="flex items-center gap-1">
                        <lucide-icon name="clock" [size]="11"></lucide-icon>
                        <span>{{ interview.time }}</span>
                      </span>
                      <span class="badge" [ngClass]="interview.mode === 'Online' ? 'badge-info' : 'badge-slate'">
                        @if (interview.mode === 'Online') {
                          <lucide-icon name="video" [size]="9"></lucide-icon>
                        } @else {
                          <lucide-icon name="map-pin" [size]="9"></lucide-icon>
                        }
                        <span>{{ interview.mode }}</span>
                      </span>
                    </div>
                  </div>

                  @if (interview.meetingLink) {
                    <a
                      [href]="interview.meetingLink"
                      target="_blank"
                      rel="noreferrer"
                      (click)="$event.stopPropagation()"
                      class="mt-3 inline-block text-xs text-indigo-600 hover:underline">
                      Join meeting link →
                    </a>
                  }
                </div>
              }
            </div>
          </section>
        }

        <!-- Completed Interviews Section -->
        @if (completed().length > 0) {
          <section>
            <h3 class="font-semibold text-slate-700 text-sm mb-3 flex items-center gap-2">
              <lucide-icon name="check-circle" [size]="14" class="text-green-500"></lucide-icon>
              <span>Completed Interviews ({{ completed().length }})</span>
            </h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              @for (interview of completed(); track interview.id) {
                <div
                  (click)="interviewsService.selectInterview(interview)"
                  class="card p-5 hover:shadow-card-hover transition-shadow cursor-pointer flex flex-col justify-between group">
                  <div>
                    <div class="flex items-start justify-between gap-3 mb-3">
                      <div class="flex items-start gap-3">
                        <div class="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center font-bold text-slate-600 flex-shrink-0 text-sm">
                          {{ interview.companyName[0] }}
                        </div>
                        <div>
                          <p class="font-semibold text-slate-900 text-sm">{{ interview.companyName }}</p>
                          <p class="text-xs text-slate-500">{{ interview.jobTitle }}</p>
                        </div>
                      </div>
                      <span class="badge flex-shrink-0" [ngClass]="interviewsService.statusBadgeClass(interview.status)">
                        {{ interview.status }}
                      </span>
                    </div>

                    <p class="text-xs font-medium text-slate-700 mb-2">{{ interview.round }}</p>

                    <div class="flex flex-wrap gap-3 text-xs text-slate-500">
                      <span class="flex items-center gap-1">
                        <lucide-icon name="calendar" [size]="11"></lucide-icon>
                        <span>{{ interview.date | date:'mediumDate' }}</span>
                      </span>
                      <span class="flex items-center gap-1">
                        <lucide-icon name="clock" [size]="11"></lucide-icon>
                        <span>{{ interview.time }}</span>
                      </span>
                    </div>
                  </div>
                </div>
              }
            </div>
          </section>
        }

        @if (myInterviews().length === 0) {
          <div class="card p-12 text-center">
            <lucide-icon name="calendar" [size]="40" class="text-slate-200 mx-auto mb-3"></lucide-icon>
            <p class="text-slate-500">No interviews scheduled yet</p>
          </div>
        }

      } @else {
        <!-- Calendar Presentation View -->
        <div class="card p-6 space-y-4">
          <div class="flex items-center justify-between border-b border-slate-100 pb-4">
            <h3 class="font-bold text-slate-900 text-base">December 2026 Schedule</h3>
            <span class="text-xs text-slate-500">{{ upcoming().length }} interview sessions</span>
          </div>

          <div class="space-y-3">
            @for (interview of myInterviews(); track interview.id) {
              <div 
                (click)="interviewsService.selectInterview(interview)"
                class="flex items-start gap-4 p-4 rounded-xl border border-slate-200 hover:border-indigo-200 hover:bg-indigo-50/20 cursor-pointer transition-all">
                <div class="text-center w-14 flex-shrink-0 py-2 bg-slate-50 rounded-lg border border-slate-200">
                  <span class="block text-xs uppercase font-bold text-indigo-600">
                    {{ interview.date | date:'MMM' }}
                  </span>
                  <span class="block text-lg font-bold text-slate-900 leading-none mt-0.5">
                    {{ interview.date | date:'dd' }}
                  </span>
                </div>

                <div class="flex-1 min-w-0">
                  <div class="flex items-start justify-between gap-2">
                    <div>
                      <p class="text-sm font-semibold text-slate-900">{{ interview.companyName }} · {{ interview.jobTitle }}</p>
                      <p class="text-xs text-indigo-700 font-medium">{{ interview.round }}</p>
                    </div>
                    <span class="badge" [ngClass]="interviewsService.statusBadgeClass(interview.status)">
                      {{ interview.status }}
                    </span>
                  </div>

                  <div class="flex items-center gap-3 mt-2 text-xs text-slate-500">
                    <span class="flex items-center gap-1">
                      <lucide-icon name="clock" [size]="11"></lucide-icon>
                      <span>{{ interview.time }}</span>
                    </span>
                    <span class="flex items-center gap-1">
                      <lucide-icon name="video" [size]="11"></lucide-icon>
                      <span>{{ interview.mode }}</span>
                    </span>
                  </div>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- Interview Details Modal -->
      @if (selectedInterview(); as interview) {
        <div
          class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
          (click)="onBackdropClick($event)">
          <div class="bg-white rounded-2xl shadow-modal w-full max-w-md p-6 animate-in zoom-in-95 duration-150">
            <div class="flex items-center justify-between mb-5">
              <h3 class="font-bold text-slate-900 font-heading text-lg">Interview Details</h3>
              <button
                type="button"
                (click)="interviewsService.selectInterview(null)"
                class="text-slate-400 hover:text-slate-600 transition-colors">
                <lucide-icon name="x" [size]="18"></lucide-icon>
              </button>
            </div>

            <div class="space-y-4">
              <div class="bg-slate-50 rounded-xl p-4">
                <p class="font-semibold text-slate-900">{{ interview.companyName }}</p>
                <p class="text-sm text-slate-500">{{ interview.jobTitle }}</p>
                <p class="text-xs font-medium text-indigo-700 mt-1">{{ interview.round }}</p>
              </div>

              <div class="space-y-2.5 text-sm">
                <div class="flex justify-between items-center py-1 border-b border-slate-100">
                  <span class="text-slate-500">Date</span>
                  <span class="font-medium text-slate-900">{{ interview.date | date:'fullDate' }}</span>
                </div>
                <div class="flex justify-between items-center py-1 border-b border-slate-100">
                  <span class="text-slate-500">Time</span>
                  <span class="font-medium text-slate-900">{{ interview.time }}</span>
                </div>
                <div class="flex justify-between items-center py-1 border-b border-slate-100">
                  <span class="text-slate-500">Mode</span>
                  <span class="font-medium text-slate-900">{{ interview.mode }}</span>
                </div>
                <div class="flex justify-between items-center py-1">
                  <span class="text-slate-500">Status</span>
                  <span class="badge" [ngClass]="interviewsService.statusBadgeClass(interview.status)">
                    {{ interview.status }}
                  </span>
                </div>
              </div>

              @if (interview.meetingLink) {
                <a
                  [href]="interview.meetingLink"
                  target="_blank"
                  rel="noreferrer"
                  class="btn-primary w-full justify-center py-2.5 mt-2 no-underline">
                  Join Interview Meeting
                </a>
              }

              @if (interview.venue) {
                <div class="flex items-center gap-2 p-3 bg-slate-50 rounded-lg text-xs text-slate-700">
                  <lucide-icon name="map-pin" [size]="13" class="text-slate-400"></lucide-icon>
                  <span>{{ interview.venue }}</span>
                </div>
              }

              @if (interview.feedback) {
                <div class="bg-amber-50 border border-amber-100 rounded-lg p-3">
                  <p class="text-xs font-medium text-amber-800 mb-1">Interview Feedback</p>
                  <p class="text-xs text-amber-700 leading-relaxed">{{ interview.feedback }}</p>
                </div>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class InterviewsComponent implements OnInit {
  interviewsService = inject(InterviewsService);

  readonly myInterviews = this.interviewsService.myInterviews;
  readonly upcoming = this.interviewsService.upcoming;
  readonly completed = this.interviewsService.completed;
  readonly view = this.interviewsService.view;
  readonly selectedInterview = this.interviewsService.selected;

  ngOnInit(): void {
    this.reload();
  }

  async reload(): Promise<void> {
    try {
      await this.interviewsService.loadMyInterviews();
    } catch {
      // Handled via interviewsService.error()
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.interviewsService.selectInterview(null);
    }
  }
}

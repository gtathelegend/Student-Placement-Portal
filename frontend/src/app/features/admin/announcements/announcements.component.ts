import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { AdminAnnouncementsService } from './announcements.service';
import { ToastService } from '../../../core/services/toast.service';
import { TimeAgoPipe } from '../../../shared/pipes/time-ago.pipe';
import { Announcement, AnnouncementCategory } from '../../../core/models';

@Component({
  selector: 'app-admin-announcements',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucideAngularModule, TimeAgoPipe],
  template: `
    <div class="max-w-5xl mx-auto space-y-5">
      <div class="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 class="page-title">Announcements</h2>
          <p class="text-slate-500 text-sm mt-1">Publish and manage placement announcements for students.</p>
        </div>
        <button (click)="openAdd()" class="btn-primary gap-1.5">
          <lucide-icon name="plus" [size]="14"></lucide-icon>
          Publish Announcement
        </button>
      </div>

      <!-- Announcements List -->
      <div class="space-y-3">
        @for (ann of service.announcements(); track ann.id) {
          <div class="card p-5">
            <div class="flex items-start justify-between gap-3 flex-wrap">
              <div class="flex items-start gap-3">
                <div class="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center flex-shrink-0">
                  <lucide-icon name="megaphone" [size]="16" class="text-indigo-600"></lucide-icon>
                </div>
                <div>
                  <div class="flex items-center gap-2 flex-wrap mb-1">
                    <h3 class="font-semibold text-slate-900 text-sm">{{ ann.title }}</h3>
                    <span class="badge text-xs" [ngClass]="service.categoryBadgeClass(ann.category)">
                      {{ ann.category }}
                    </span>
                    <span class="badge text-xs" [ngClass]="
                      ann.priority === 'High' ? 'badge-danger' :
                      ann.priority === 'Medium' ? 'badge-warning' : 'badge-slate'
                    ">
                      {{ ann.priority }} Priority
                    </span>
                  </div>
                  <p class="text-xs text-slate-600 leading-relaxed line-clamp-2">{{ ann.content }}</p>
                  <div class="flex items-center gap-3 mt-2 text-xs text-slate-400">
                    <span>{{ ann.author }}</span>
                    <span>·</span>
                    <span>{{ ann.publishedAt | timeAgo }}</span>
                    <span>·</span>
                    <span>For: {{ ann.targetAudience }}</span>
                  </div>
                </div>
              </div>
              <div class="flex gap-1">
                <button (click)="openEdit(ann)" class="btn-ghost p-1.5" title="Edit Announcement">
                  <lucide-icon name="edit-2" [size]="13"></lucide-icon>
                </button>
                <button (click)="deleteId.set(ann.id)" class="btn-ghost p-1.5 text-red-500 hover:bg-red-50" title="Delete Announcement">
                  <lucide-icon name="trash-2" [size]="13"></lucide-icon>
                </button>
              </div>
            </div>
          </div>
        } @empty {
          <div class="card p-8 text-center text-slate-400 text-sm">
            No announcements published yet.
          </div>
        }
      </div>

      <!-- Add/Edit Modal -->
      @if (showModal()) {
        <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" (click)="onBackdropClick($event)">
          <div class="bg-white rounded-2xl shadow-modal w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between mb-5">
              <h3 class="font-bold text-slate-900 font-heading">
                {{ editItem() ? 'Edit Announcement' : 'Publish Announcement' }}
              </h3>
              <button (click)="showModal.set(false)" class="text-slate-400 hover:text-slate-600">
                <lucide-icon name="x" [size]="18"></lucide-icon>
              </button>
            </div>

            <form [formGroup]="announcementForm" (ngSubmit)="save()" class="space-y-4">
              <div>
                <label class="label">Title *</label>
                <input formControlName="title" class="input text-sm" placeholder="Announcement title" />
              </div>

              <div>
                <label class="label">Content *</label>
                <textarea formControlName="content" rows="4" class="input text-sm resize-none" placeholder="Write your announcement..."></textarea>
              </div>

              <div class="grid grid-cols-3 gap-3">
                <div>
                  <label class="label">Category</label>
                  <select formControlName="category" class="input text-sm">
                    @for (cat of service.categories; track cat) {
                      <option [value]="cat">{{ cat }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="label">Priority</label>
                  <select formControlName="priority" class="input text-sm">
                    @for (p of service.priorities; track p) {
                      <option [value]="p">{{ p }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="label">Target</label>
                  <select formControlName="targetAudience" class="input text-sm">
                    <option value="All">All</option>
                    <option value="Students">Students</option>
                    <option value="Specific Department">Specific Department</option>
                  </select>
                </div>
              </div>

              <div class="flex gap-3 mt-5 pt-2">
                <button type="button" (click)="showModal.set(false)" class="btn-secondary flex-1 justify-center">
                  Cancel
                </button>
                <button type="submit" [disabled]="saving()" class="btn-primary flex-1 justify-center">
                  @if (saving()) {
                    <lucide-icon name="loader" [size]="14" class="animate-spin"></lucide-icon>
                    <span>Publishing...</span>
                  } @else {
                    <lucide-icon name="check" [size]="14"></lucide-icon>
                    <span>{{ editItem() ? 'Update' : 'Publish' }}</span>
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Delete Confirmation Modal -->
      @if (deleteId()) {
        <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" (click)="onDeleteBackdropClick($event)">
          <div class="bg-white rounded-2xl shadow-modal w-full max-w-sm p-6 text-center">
            <div class="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-3">
              <lucide-icon name="trash-2" [size]="22" class="text-red-600"></lucide-icon>
            </div>
            <h3 class="font-bold text-slate-900 mb-2">Delete Announcement</h3>
            <p className="text-sm text-slate-500 mb-5">This announcement will be permanently removed.</p>
            <div class="flex gap-3">
              <button (click)="deleteId.set(null)" class="btn-secondary flex-1 justify-center">
                Cancel
              </button>
              <button (click)="confirmDelete()" class="btn-danger flex-1 justify-center">
                Delete
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class AnnouncementsComponent {
  readonly service = inject(AdminAnnouncementsService);
  readonly toast = inject(ToastService);
  private fb = inject(FormBuilder);

  readonly showModal = signal(false);
  readonly editItem = signal<Announcement | null>(null);
  readonly saving = signal(false);
  readonly deleteId = signal<string | null>(null);

  ngOnInit(): void {
    this.service.loadAnnouncements().catch(() => {});
  }

  readonly announcementForm = this.fb.group({
    title: ['', Validators.required],
    content: ['', Validators.required],
    category: ['General' as AnnouncementCategory, Validators.required],
    priority: ['Medium' as 'High' | 'Medium' | 'Low', Validators.required],
    targetAudience: ['All' as Announcement['targetAudience'], Validators.required]
  });

  openAdd(): void {
    this.editItem.set(null);
    this.announcementForm.reset({
      title: '',
      content: '',
      category: 'General',
      priority: 'Medium',
      targetAudience: 'All'
    });
    this.showModal.set(true);
  }

  openEdit(ann: Announcement): void {
    this.editItem.set(ann);
    this.announcementForm.patchValue({
      title: ann.title,
      content: ann.content,
      category: ann.category,
      priority: ann.priority,
      targetAudience: ann.targetAudience
    });
    this.showModal.set(true);
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.showModal.set(false);
    }
  }

  onDeleteBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.deleteId.set(null);
    }
  }

  async save(): Promise<void> {
    if (this.announcementForm.invalid) {
      this.toast.error('Title and content are required');
      return;
    }

    this.saving.set(true);
    try {
      const formVal = this.announcementForm.getRawValue() as {
        title: string;
        content: string;
        category: AnnouncementCategory;
        priority: 'High' | 'Medium' | 'Low';
        targetAudience: Announcement['targetAudience'];
      };

      const currentEdit = this.editItem();
      if (currentEdit) {
        await this.service.updateAnnouncement(currentEdit.id, formVal);
        this.toast.success('Announcement updated!');
      } else {
        await this.service.publishAnnouncement(formVal);
        this.toast.success('Announcement published!');
      }
      this.showModal.set(false);
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to save announcement');
    } finally {
      this.saving.set(false);
    }
  }

  async confirmDelete(): Promise<void> {
    const id = this.deleteId();
    if (!id) return;
    try {
      await this.service.deleteAnnouncement(id);
      this.deleteId.set(null);
      this.toast.success('Announcement deleted');
    } catch (err: any) {
      this.deleteId.set(null);
      this.toast.error(err?.error?.error || 'Failed to delete announcement');
    }
  }
}

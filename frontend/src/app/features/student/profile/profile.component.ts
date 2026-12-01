import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { ProfileService, SkillCategoryKey } from './profile.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, LucideAngularModule],
  template: `
    <div class="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-200">
      @if (profileService.loading() && !student().id) {
        <div class="card p-12 text-center space-y-3">
          <lucide-icon name="loader" [size]="28" class="animate-spin text-indigo-600 mx-auto"></lucide-icon>
          <p class="text-sm text-slate-500">Loading your profile...</p>
        </div>
      } @else if (profileService.error() && !student().id) {
        <div class="card p-8 text-center space-y-3 border-red-200 bg-red-50/40">
          <lucide-icon name="alert-circle" [size]="28" class="text-red-500 mx-auto"></lucide-icon>
          <p class="text-sm font-medium text-red-700">{{ profileService.error() }}</p>
          <button type="button" (click)="reloadProfile()" class="btn-primary text-xs py-1.5 px-4">
            Retry
          </button>
        </div>
      } @else {
        <div class="grid grid-cols-1 xl:grid-cols-3 gap-6">
          
          <!-- Left Column: Profile Card, Quick Info, Resume -->
          <div class="space-y-4">
            <!-- Profile Card -->
            <div class="card p-6 text-center">
              <div class="relative inline-block">
                @if (student().avatar) {
                  <img
                    [src]="student().avatar"
                    [alt]="student().name || 'Student avatar'"
                    class="w-24 h-24 rounded-full object-cover mx-auto border-2 border-indigo-100 shadow-sm" />
                } @else {
                  <div class="w-24 h-24 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mx-auto text-2xl font-bold text-white font-heading">
                    {{ profileService.getInitials(student().name) }}
                  </div>
                }
                <label
                  title="Upload avatar"
                  class="absolute bottom-0 right-0 w-7 h-7 bg-indigo-600 rounded-full flex items-center justify-center border-2 border-white text-white hover:bg-indigo-700 transition-colors shadow-sm cursor-pointer">
                  @if (profileService.uploadingAvatar()) {
                    <lucide-icon name="loader" [size]="12" class="animate-spin"></lucide-icon>
                  } @else {
                    <lucide-icon name="camera" [size]="12"></lucide-icon>
                  }
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                    class="hidden"
                    [disabled]="profileService.uploadingAvatar()"
                    (change)="onAvatarSelected($event)" />
                </label>
              </div>
              @if (student().avatar) {
                <div class="mt-2">
                  <button
                    type="button"
                    (click)="removeAvatar()"
                    [disabled]="profileService.uploadingAvatar()"
                    class="text-[11px] text-red-600 hover:underline">
                    Remove Photo
                  </button>
                </div>
              }

              <h2 class="font-bold text-slate-900 text-lg font-heading mt-3">{{ student().name || 'Student' }}</h2>
              <p class="text-sm text-slate-500">{{ student().studentId || 'Student ID not set' }}</p>
              
              <div class="flex items-center justify-center gap-1.5 mt-1">
                <lucide-icon name="graduation-cap" [size]="13" class="text-indigo-600"></lucide-icon>
                <p class="text-xs text-indigo-700 font-medium">{{ student().course || 'Course not specified' }}</p>
              </div>
              <p class="text-xs text-slate-500 mt-0.5">{{ student().specialization || student().department || 'Department not specified' }}</p>

              <!-- Profile completion -->
              <div class="mt-4 p-3 bg-slate-50 rounded-lg">
                <div class="flex items-center justify-between mb-1.5">
                  <span class="text-xs text-slate-600 font-medium">Profile Completion</span>
                  <span class="text-xs font-bold text-indigo-700">{{ student().profileCompletion }}%</span>
                </div>
                <div class="bg-slate-200 rounded-full h-1.5">
                  <div 
                    class="bg-indigo-600 rounded-full h-1.5 transition-all duration-300" 
                    [style.width.%]="student().profileCompletion">
                  </div>
                </div>
              </div>
            </div>

            <!-- Quick Info -->
            <div class="card p-5 space-y-3">
              <div class="flex items-start gap-3">
                <lucide-icon name="mail" [size]="14" class="text-slate-400 mt-0.5 flex-shrink-0"></lucide-icon>
                <span class="text-sm text-slate-700 leading-tight">{{ student().email }}</span>
              </div>
              <div class="flex items-start gap-3">
                <lucide-icon name="phone" [size]="14" class="text-slate-400 mt-0.5 flex-shrink-0"></lucide-icon>
                <span class="text-sm text-slate-700 leading-tight">{{ student().phone || 'Not provided' }}</span>
              </div>
              <div class="flex items-start gap-3">
                <lucide-icon name="map-pin" [size]="14" class="text-slate-400 mt-0.5 flex-shrink-0"></lucide-icon>
                <span class="text-sm text-slate-700 leading-tight">{{ student().address || 'Address not provided' }}</span>
              </div>
              <div class="flex items-start gap-3">
                <lucide-icon name="calendar" [size]="14" class="text-slate-400 mt-0.5 flex-shrink-0"></lucide-icon>
                <span class="text-sm text-slate-700 leading-tight">Graduating {{ student().graduationYear }}</span>
              </div>
            </div>

            <!-- Resume -->
            <div class="card p-5">
              <h3 class="font-semibold text-slate-900 text-sm mb-3">Resume</h3>
              <div class="bg-slate-50 border border-slate-200 border-dashed rounded-lg p-4 text-center">
                @if (student().resumeUrl) {
                  <p class="text-xs font-medium text-slate-700 truncate" [title]="resumeFileName()">
                    {{ resumeFileName() }}
                  </p>
                  <p class="text-xs text-green-600 mt-0.5">Stored securely in private bucket</p>
                } @else {
                  <p class="text-xs font-medium text-slate-500">No resume uploaded yet</p>
                  <p class="text-xs text-slate-400 mt-0.5">PDF or DOCX, max 5 MB</p>
                }
              </div>
              <div class="grid grid-cols-2 gap-2 mt-3">
                <button 
                  type="button"
                  (click)="downloadResume()"
                  [disabled]="!student().resumeUrl || downloadingResume()"
                  class="btn-secondary text-xs py-1.5 justify-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed">
                  @if (downloadingResume()) {
                    <lucide-icon name="loader" [size]="12" class="animate-spin"></lucide-icon> Opening...
                  } @else {
                    <lucide-icon name="download" [size]="12"></lucide-icon> Download
                  }
                </button>
                <label class="btn-primary text-xs py-1.5 justify-center gap-1 cursor-pointer"
                       [class.opacity-60]="profileService.uploadingResume()">
                  @if (profileService.uploadingResume()) {
                    <lucide-icon name="loader" [size]="12" class="animate-spin"></lucide-icon> Uploading...
                  } @else {
                    <lucide-icon name="upload" [size]="12"></lucide-icon> {{ student().resumeUrl ? 'Replace' : 'Upload' }}
                  }
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    class="hidden"
                    [disabled]="profileService.uploadingResume()"
                    (change)="onFileSelected($event)" />
                </label>
              </div>
              @if (student().resumeUrl) {
                <button
                  type="button"
                  (click)="removeResume()"
                  [disabled]="profileService.uploadingResume()"
                  class="mt-2 w-full text-xs text-red-600 hover:text-red-700 py-1 hover:bg-red-50 rounded transition-colors">
                  Delete Resume
                </button>
              }
            </div>
          </div>

          <!-- Right Column: Personal Info, Academic Info, Skills, Projects, Certifications, Experience -->
          <div class="xl:col-span-2 space-y-4">
            
            <!-- Personal Information -->
            <div class="card p-5">
              <div class="flex items-center justify-between mb-4">
                <h3 class="font-semibold text-slate-900 text-sm">Personal Information</h3>
                @if (editingSection() !== 'personal') {
                  <button (click)="startEdit('personal')" class="btn-ghost text-xs py-1.5 px-2.5 gap-1.5">
                    <lucide-icon name="edit-2" [size]="13"></lucide-icon> Edit
                  </button>
                } @else {
                  <div class="flex gap-2">
                    <button (click)="savePersonalEdit()" [disabled]="profileService.saving()" class="btn-primary text-xs py-1.5 px-2.5 gap-1">
                      <lucide-icon name="check" [size]="12"></lucide-icon> Save
                    </button>
                    <button (click)="cancelEdit()" [disabled]="profileService.saving()" class="btn-secondary text-xs py-1.5 px-2.5">
                      <lucide-icon name="x" [size]="12"></lucide-icon>
                    </button>
                  </div>
                }
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p class="text-xs text-slate-500 font-medium">Full Name</p>
                  @if (editingSection() === 'personal') {
                    <input [(ngModel)]="personalForm.name" class="input mt-1 text-sm py-1.5" />
                  } @else {
                    <p class="text-sm text-slate-900 mt-0.5 font-medium">{{ student().name || '—' }}</p>
                  }
                </div>

                <div>
                  <p class="text-xs text-slate-500 font-medium">Email</p>
                  <p class="text-sm text-slate-900 mt-0.5 font-medium">{{ student().email }}</p>
                </div>

                <div>
                  <p class="text-xs text-slate-500 font-medium">Phone</p>
                  @if (editingSection() === 'personal') {
                    <input [(ngModel)]="personalForm.phone" class="input mt-1 text-sm py-1.5" />
                  } @else {
                    <p class="text-sm text-slate-900 mt-0.5 font-medium">{{ student().phone || '—' }}</p>
                  }
                </div>

                <div>
                  <p class="text-xs text-slate-500 font-medium">Date of Birth</p>
                  @if (editingSection() === 'personal') {
                    <input type="date" [(ngModel)]="personalForm.dob" class="input mt-1 text-sm py-1.5" />
                  } @else {
                    <p class="text-sm text-slate-900 mt-0.5 font-medium">{{ student().dob ? (student().dob | date:'mediumDate') : '—' }}</p>
                  }
                </div>

                <div class="sm:col-span-2">
                  <p class="text-xs text-slate-500 font-medium">Address</p>
                  @if (editingSection() === 'personal') {
                    <input [(ngModel)]="personalForm.address" class="input mt-1 text-sm py-1.5" />
                  } @else {
                    <p class="text-sm text-slate-900 mt-0.5 font-medium">{{ student().address || '—' }}</p>
                  }
                </div>
              </div>
            </div>

            <!-- Academic Information -->
            <div class="card p-5">
              <div class="flex items-center justify-between mb-4">
                <h3 class="font-semibold text-slate-900 text-sm">Academic Information</h3>
                @if (editingSection() !== 'academic') {
                  <button (click)="startEdit('academic')" class="btn-ghost text-xs py-1.5 px-2.5 gap-1.5">
                    <lucide-icon name="edit-2" [size]="13"></lucide-icon> Edit
                  </button>
                } @else {
                  <div class="flex gap-2">
                    <button (click)="saveAcademicEdit()" [disabled]="profileService.saving()" class="btn-primary text-xs py-1.5 px-2.5 gap-1">
                      <lucide-icon name="check" [size]="12"></lucide-icon> Save
                    </button>
                    <button (click)="cancelEdit()" [disabled]="profileService.saving()" class="btn-secondary text-xs py-1.5 px-2.5">
                      <lucide-icon name="x" [size]="12"></lucide-icon>
                    </button>
                  </div>
                }
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <p class="text-xs text-slate-500 font-medium">University</p>
                  <p class="text-sm text-slate-900 mt-0.5 font-medium">{{ student().university }}</p>
                </div>
                <div>
                  <p class="text-xs text-slate-500 font-medium">Course</p>
                  @if (editingSection() === 'academic') {
                    <input [(ngModel)]="academicForm.course" class="input mt-1 text-sm py-1.5" />
                  } @else {
                    <p class="text-sm text-slate-900 mt-0.5 font-medium">{{ student().course || '—' }}</p>
                  }
                </div>
                <div>
                  <p class="text-xs text-slate-500 font-medium">Department</p>
                  @if (editingSection() === 'academic') {
                    <input [(ngModel)]="academicForm.department" class="input mt-1 text-sm py-1.5" />
                  } @else {
                    <p class="text-sm text-slate-900 mt-0.5 font-medium">{{ student().department || '—' }}</p>
                  }
                </div>
                <div>
                  <p class="text-xs text-slate-500 font-medium">Specialization</p>
                  @if (editingSection() === 'academic') {
                    <input [(ngModel)]="academicForm.specialization" class="input mt-1 text-sm py-1.5" />
                  } @else {
                    <p class="text-sm text-slate-900 mt-0.5 font-medium">{{ student().specialization || '—' }}</p>
                  }
                </div>
                <div>
                  <p class="text-xs text-slate-500 font-medium">Semester</p>
                  @if (editingSection() === 'academic') {
                    <input type="number" min="1" max="12" [(ngModel)]="academicForm.semester" class="input mt-1 text-sm py-1.5" />
                  } @else {
                    <p class="text-sm text-slate-900 mt-0.5 font-medium">Semester {{ student().semester }}</p>
                  }
                </div>
                <div>
                  <p class="text-xs text-slate-500 font-medium">CGPA</p>
                  @if (editingSection() === 'academic') {
                    <input 
                      type="number" 
                      step="0.01" 
                      min="0" 
                      max="10" 
                      [(ngModel)]="academicForm.cgpa" 
                      class="input mt-1 text-sm py-1.5" />
                  } @else {
                    <p class="text-sm mt-0.5 font-bold text-indigo-700">{{ student().cgpa }} / 10</p>
                  }
                </div>
                <div>
                  <p class="text-xs text-slate-500 font-medium">10th Percentage</p>
                  @if (editingSection() === 'academic') {
                    <input type="number" step="0.1" min="0" max="100" [(ngModel)]="academicForm.tenthPercent" class="input mt-1 text-sm py-1.5" />
                  } @else {
                    <p class="text-sm text-slate-900 mt-0.5 font-medium">{{ student().tenthPercent }}%</p>
                  }
                </div>
                <div>
                  <p class="text-xs text-slate-500 font-medium">12th Percentage</p>
                  @if (editingSection() === 'academic') {
                    <input type="number" step="0.1" min="0" max="100" [(ngModel)]="academicForm.twelfthPercent" class="input mt-1 text-sm py-1.5" />
                  } @else {
                    <p class="text-sm text-slate-900 mt-0.5 font-medium">{{ student().twelfthPercent }}%</p>
                  }
                </div>
                <div>
                  <p class="text-xs text-slate-500 font-medium">Graduation Year</p>
                  @if (editingSection() === 'academic') {
                    <input type="number" min="2020" max="2035" [(ngModel)]="academicForm.graduationYear" class="input mt-1 text-sm py-1.5" />
                  } @else {
                    <p class="text-sm text-slate-900 mt-0.5 font-medium">{{ student().graduationYear }}</p>
                  }
                </div>
              </div>
            </div>

            <!-- Skills & Technologies -->
            <div class="card p-5">
              <h3 class="font-semibold text-slate-900 text-sm mb-4">Skills & Technologies</h3>
              
              @for (cat of skillCategories; track cat.key) {
                <div class="mb-4 last:mb-0">
                  <p class="text-xs text-slate-500 font-medium mb-2">{{ cat.label }}</p>
                  <div class="flex flex-wrap gap-2 items-center">
                    @for (skillItem of profileService.skillsByCategory()[cat.key]; track skillItem.id) {
                      <span class="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 border border-indigo-100 text-xs font-medium px-2.5 py-1 rounded-full">
                        <span>{{ skillItem.name }}</span>
                        <button 
                          type="button" 
                          (click)="removeSkill(skillItem.id)"
                          [disabled]="profileService.saving()"
                          class="text-indigo-400 hover:text-indigo-700 transition-colors">
                          <lucide-icon name="x" [size]="11"></lucide-icon>
                        </button>
                      </span>
                    } @empty {
                      <span class="text-xs text-slate-400 italic">No {{ cat.label.toLowerCase() }} added</span>
                    }
                    
                    <div class="flex items-center gap-1">
                      <input
                        type="text"
                        [(ngModel)]="newSkillInputs[cat.key]"
                        (keydown.enter)="addSkill(cat.key)"
                        [placeholder]="'Add ' + cat.label.toLowerCase() + '...'"
                        class="text-xs border border-slate-200 rounded-full px-2.5 py-1 outline-none focus:ring-1 focus:ring-indigo-500 w-36"
                      />
                      <button 
                        type="button"
                        (click)="addSkill(cat.key)"
                        [disabled]="profileService.saving()"
                        class="w-5 h-5 bg-indigo-600 rounded-full flex items-center justify-center text-white flex-shrink-0 hover:bg-indigo-700 transition-colors">
                        <lucide-icon name="plus" [size]="10"></lucide-icon>
                      </button>
                    </div>
                  </div>
                </div>
              }
            </div>

            <!-- Projects -->
            <div class="card p-5">
              <div class="flex items-center justify-between mb-4">
                <h3 class="font-semibold text-slate-900 text-sm">Projects</h3>
                <button 
                  type="button" 
                  (click)="showAddProject = !showAddProject" 
                  class="btn-primary text-xs py-1.5 px-2.5 gap-1">
                  <lucide-icon name="plus" [size]="12"></lucide-icon> Add Project
                </button>
              </div>

              @if (showAddProject) {
                <div class="p-4 mb-4 bg-indigo-50/50 rounded-xl border border-indigo-100 space-y-3">
                  <p class="font-medium text-xs text-indigo-900">Add New Project</p>
                  <input [(ngModel)]="newProject.title" placeholder="Project Title *" class="input text-xs py-1.5" />
                  <textarea [(ngModel)]="newProject.description" placeholder="Project Description *" rows="2" class="input text-xs"></textarea>
                  <input [(ngModel)]="newProject.link" placeholder="Project Link (GitHub/Live URL)" class="input text-xs py-1.5" />
                  <input [(ngModel)]="newProjectTech" placeholder="Technologies (comma-separated, e.g. Angular, Node.js)" class="input text-xs py-1.5" />
                  <div class="flex justify-end gap-2">
                    <button type="button" (click)="showAddProject = false" class="btn-secondary text-xs py-1 px-3">Cancel</button>
                    <button type="button" (click)="saveProject()" [disabled]="profileService.saving()" class="btn-primary text-xs py-1 px-3">Save Project</button>
                  </div>
                </div>
              }

              @if (student().projects.length === 0) {
                <div class="text-center py-6">
                  <p class="text-sm text-slate-400">No projects added yet</p>
                </div>
              } @else {
                <div class="space-y-4">
                  @for (project of student().projects; track project.id) {
                    <div class="p-4 bg-slate-50 rounded-lg border border-slate-100">
                      <div class="flex items-start justify-between gap-2">
                        <h4 class="font-semibold text-slate-900 text-sm">{{ project.title }}</h4>
                        <div class="flex items-center gap-2">
                          @if (project.link) {
                            <a 
                              [href]="project.link" 
                              target="_blank" 
                              rel="noreferrer" 
                              class="text-indigo-600 hover:text-indigo-700 flex-shrink-0">
                              <lucide-icon name="external-link" [size]="14"></lucide-icon>
                            </a>
                          }
                          <button type="button" (click)="deleteProject(project.id)" class="text-slate-400 hover:text-red-600">
                            <lucide-icon name="trash-2" [size]="13"></lucide-icon>
                          </button>
                        </div>
                      </div>
                      <p class="text-xs text-slate-600 mt-1 leading-relaxed">{{ project.description }}</p>
                      <div class="flex flex-wrap gap-1.5 mt-2">
                        @for (t of project.technologies; track t) {
                          <span class="text-xs bg-white border border-slate-200 text-slate-600 px-2 py-0.5 rounded-full">{{ t }}</span>
                        }
                      </div>
                    </div>
                  }
                </div>
              }
            </div>

            <!-- Certifications -->
            <div class="card p-5">
              <div class="flex items-center justify-between mb-4">
                <h3 class="font-semibold text-slate-900 text-sm">Certifications</h3>
                <button 
                  type="button" 
                  (click)="showAddCert = !showAddCert" 
                  class="btn-primary text-xs py-1.5 px-2.5 gap-1">
                  <lucide-icon name="plus" [size]="12"></lucide-icon> Add
                </button>
              </div>

              @if (showAddCert) {
                <div class="p-4 mb-4 bg-indigo-50/50 rounded-xl border border-indigo-100 space-y-3">
                  <p class="font-medium text-xs text-indigo-900">Add Certification</p>
                  <input [(ngModel)]="newCert.name" placeholder="Certification Name *" class="input text-xs py-1.5" />
                  <input [(ngModel)]="newCert.organization" placeholder="Issuing Organization *" class="input text-xs py-1.5" />
                  <input [(ngModel)]="newCert.issueDate" type="date" class="input text-xs py-1.5" />
                  <input [(ngModel)]="newCert.credentialUrl" placeholder="Credential URL (Optional)" class="input text-xs py-1.5" />
                  <div class="flex justify-end gap-2">
                    <button type="button" (click)="showAddCert = false" class="btn-secondary text-xs py-1 px-3">Cancel</button>
                    <button type="button" (click)="saveCert()" [disabled]="profileService.saving()" class="btn-primary text-xs py-1 px-3">Save Certification</button>
                  </div>
                </div>
              }

              @if (student().certifications.length === 0) {
                <div class="text-center py-6">
                  <p class="text-sm text-slate-400">No certifications added yet</p>
                </div>
              } @else {
                <div class="space-y-3">
                  @for (cert of student().certifications; track cert.id) {
                    <div class="flex items-start justify-between gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
                      <div class="flex items-start gap-3">
                        <div class="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center flex-shrink-0 text-indigo-700">
                          <lucide-icon name="check" [size]="14"></lucide-icon>
                        </div>
                        <div>
                          <p class="font-medium text-sm text-slate-900">{{ cert.name }}</p>
                          <p class="text-xs text-slate-500">{{ cert.organization }} · Issued {{ cert.issueDate | date:'mediumDate' }}</p>
                          @if (cert.credentialUrl) {
                            <a 
                              [href]="cert.credentialUrl" 
                              target="_blank" 
                              rel="noreferrer" 
                              class="text-xs text-indigo-600 hover:underline flex items-center gap-1 mt-0.5">
                              <lucide-icon name="external-link" [size]="10"></lucide-icon> View credential
                            </a>
                          }
                        </div>
                      </div>
                      <button type="button" (click)="deleteCert(cert.id)" class="text-slate-400 hover:text-red-600">
                        <lucide-icon name="trash-2" [size]="13"></lucide-icon>
                      </button>
                    </div>
                  }
                </div>
              }
            </div>

            <!-- Work Experience -->
            <div class="card p-5">
              <div class="flex items-center justify-between mb-4">
                <h3 class="font-semibold text-slate-900 text-sm">Work Experience & Internships</h3>
                <button 
                  type="button" 
                  (click)="showAddExp = !showAddExp" 
                  class="btn-primary text-xs py-1.5 px-2.5 gap-1">
                  <lucide-icon name="plus" [size]="12"></lucide-icon> Add
                </button>
              </div>

              @if (showAddExp) {
                <div class="p-4 mb-4 bg-indigo-50/50 rounded-xl border border-indigo-100 space-y-3">
                  <p class="font-medium text-xs text-indigo-900">Add Experience</p>
                  <input [(ngModel)]="newExp.role" placeholder="Job Title / Role *" class="input text-xs py-1.5" />
                  <input [(ngModel)]="newExp.organization" placeholder="Company / Organization *" class="input text-xs py-1.5" />
                  <div class="grid grid-cols-2 gap-2">
                    <input [(ngModel)]="newExp.startDate" type="date" placeholder="Start Date *" class="input text-xs py-1.5" />
                    <input [(ngModel)]="newExp.endDate" type="date" placeholder="End Date (Optional)" class="input text-xs py-1.5" />
                  </div>
                  <textarea [(ngModel)]="newExp.description" placeholder="Brief description of responsibilities and achievements *" rows="2" class="input text-xs"></textarea>
                  <div class="flex justify-end gap-2">
                    <button type="button" (click)="showAddExp = false" class="btn-secondary text-xs py-1 px-3">Cancel</button>
                    <button type="button" (click)="saveExp()" [disabled]="profileService.saving()" class="btn-primary text-xs py-1 px-3">Save Experience</button>
                  </div>
                </div>
              }

              @if (student().workExperience.length === 0) {
                <div class="text-center py-6">
                  <p class="text-sm text-slate-400">No work experience added yet</p>
                </div>
              } @else {
                <div class="space-y-4">
                  @for (exp of student().workExperience; track exp.id) {
                    <div class="p-4 bg-slate-50 rounded-lg border border-slate-100">
                      <div class="flex items-start justify-between">
                        <div>
                          <p class="font-semibold text-slate-900 text-sm">{{ exp.role }}</p>
                          <p class="text-xs text-indigo-700 font-medium">{{ exp.organization }}</p>
                          <p class="text-xs text-slate-500">
                            {{ exp.startDate | date:'mediumDate' }} – {{ exp.endDate ? (exp.endDate | date:'mediumDate') : 'Present' }}
                          </p>
                        </div>
                        <button type="button" (click)="deleteExp(exp.id)" class="text-slate-400 hover:text-red-600">
                          <lucide-icon name="trash-2" [size]="13"></lucide-icon>
                        </button>
                      </div>
                      <p class="text-xs text-slate-600 mt-2 leading-relaxed">{{ exp.description }}</p>
                    </div>
                  }
                </div>
              }
            </div>

          </div>
        </div>
      }
    </div>
  `
})
export class ProfileComponent implements OnInit {
  profileService = inject(ProfileService);
  private toast = inject(ToastService);

  readonly student = this.profileService.student;
  readonly downloadingResume = signal(false);
  readonly resumeFileName = computed(() => {
    const path = this.student().resumeUrl;
    if (!path) return '';
    const parts = path.split('/');
    return parts[parts.length - 1] || 'resume.pdf';
  });

  editingSection = signal<string | null>(null);

  personalForm = {
    name: '',
    phone: '',
    address: '',
    dob: ''
  };

  academicForm = {
    cgpa: 0,
    tenthPercent: 0,
    twelfthPercent: 0,
    semester: 1,
    course: '',
    department: '',
    specialization: '',
    graduationYear: 2027
  };

  readonly skillCategories: { label: string; key: SkillCategoryKey }[] = [
    { label: 'Technical Skills', key: 'skills' },
    { label: 'Programming Languages', key: 'programmingLanguages' },
    { label: 'Frameworks & Libraries', key: 'frameworks' },
    { label: 'Tools & Technologies', key: 'tools' }
  ];

  newSkillInputs: Record<SkillCategoryKey, string> = {
    skills: '',
    programmingLanguages: '',
    frameworks: '',
    tools: ''
  };

  showAddProject = false;
  newProject = {
    title: '',
    description: '',
    link: ''
  };
  newProjectTech = '';

  showAddCert = false;
  newCert = {
    name: '',
    organization: '',
    issueDate: '',
    credentialUrl: ''
  };

  showAddExp = false;
  newExp = {
    organization: '',
    role: '',
    startDate: '',
    endDate: '',
    description: ''
  };

  ngOnInit(): void {
    this.reloadProfile();
  }

  async reloadProfile(): Promise<void> {
    try {
      await this.profileService.loadProfile();
    } catch {
      // Error state is handled via profileService.error()
    }
  }

  startEdit(section: string): void {
    this.editingSection.set(section);
    const s = this.student();
    if (section === 'personal') {
      this.personalForm = {
        name: s.name,
        phone: s.phone,
        address: s.address,
        dob: s.dob ? s.dob.split('T')[0] : ''
      };
    } else if (section === 'academic') {
      this.academicForm = {
        cgpa: s.cgpa,
        tenthPercent: s.tenthPercent,
        twelfthPercent: s.twelfthPercent,
        semester: s.semester,
        course: s.course,
        department: s.department,
        specialization: s.specialization,
        graduationYear: s.graduationYear
      };
    }
  }

  cancelEdit(): void {
    this.editingSection.set(null);
  }

  async savePersonalEdit(): Promise<void> {
    if (!this.personalForm.name.trim()) {
      this.toast.error('Full name is required');
      return;
    }
    try {
      await this.profileService.updatePersonalInfo({
        name: this.personalForm.name.trim(),
        phone: this.personalForm.phone.trim(),
        address: this.personalForm.address.trim(),
        dob: this.personalForm.dob || undefined
      });
      this.editingSection.set(null);
      this.toast.success('Personal information updated successfully!');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to update personal information');
    }
  }

  async saveAcademicEdit(): Promise<void> {
    const { cgpa, tenthPercent, twelfthPercent, semester } = this.academicForm;
    if (isNaN(cgpa) || cgpa < 0 || cgpa > 10) {
      this.toast.error('CGPA must be between 0 and 10');
      return;
    }
    if (isNaN(tenthPercent) || tenthPercent < 0 || tenthPercent > 100) {
      this.toast.error('10th percentage must be between 0 and 100');
      return;
    }
    if (isNaN(twelfthPercent) || twelfthPercent < 0 || twelfthPercent > 100) {
      this.toast.error('12th percentage must be between 0 and 100');
      return;
    }
    if (isNaN(semester) || semester < 1 || semester > 12) {
      this.toast.error('Semester must be between 1 and 12');
      return;
    }

    try {
      await this.profileService.updateAcademicInfo({
        cgpa: Number(cgpa),
        tenth_percent: Number(tenthPercent),
        twelfth_percent: Number(twelfthPercent),
        semester: Number(semester),
        course: this.academicForm.course.trim(),
        department: this.academicForm.department.trim(),
        specialization: this.academicForm.specialization.trim(),
        graduation_year: Number(this.academicForm.graduationYear)
      });
      this.editingSection.set(null);
      this.toast.success('Academic information updated successfully!');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to update academic information');
    }
  }

  async addSkill(category: SkillCategoryKey): Promise<void> {
    const skill = this.newSkillInputs[category];
    if (!skill || !skill.trim()) return;
    try {
      await this.profileService.addSkill(category, skill);
      this.newSkillInputs[category] = '';
      this.toast.success('Skill added!');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to add skill');
    }
  }

  async removeSkill(skillLinkId: string): Promise<void> {
    try {
      await this.profileService.removeSkill(skillLinkId);
      this.toast.success('Skill removed');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to remove skill');
    }
  }

  async saveProject(): Promise<void> {
    if (!this.newProject.title.trim() || !this.newProject.description.trim()) {
      this.toast.error('Project title and description are required');
      return;
    }
    const tech = this.newProjectTech
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);
    try {
      await this.profileService.addProject({
        title: this.newProject.title.trim(),
        description: this.newProject.description.trim(),
        technologies: tech.length > 0 ? tech : ['General'],
        link: this.newProject.link.trim() || undefined
      });
      this.newProject = { title: '', description: '', link: '' };
      this.newProjectTech = '';
      this.showAddProject = false;
      this.toast.success('Project added successfully!');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to add project');
    }
  }

  async deleteProject(projectId: string): Promise<void> {
    try {
      await this.profileService.deleteProject(projectId);
      this.toast.success('Project removed');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to remove project');
    }
  }

  async saveCert(): Promise<void> {
    if (!this.newCert.name.trim() || !this.newCert.organization.trim()) {
      this.toast.error('Certification name and issuing organization are required');
      return;
    }
    try {
      await this.profileService.addCertification({
        name: this.newCert.name.trim(),
        organization: this.newCert.organization.trim(),
        issueDate: this.newCert.issueDate || new Date().toISOString().split('T')[0],
        credentialUrl: this.newCert.credentialUrl.trim() || undefined
      });
      this.newCert = { name: '', organization: '', issueDate: '', credentialUrl: '' };
      this.showAddCert = false;
      this.toast.success('Certification added successfully!');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to add certification');
    }
  }

  async deleteCert(certId: string): Promise<void> {
    try {
      await this.profileService.deleteCertification(certId);
      this.toast.success('Certification removed');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to remove certification');
    }
  }

  async saveExp(): Promise<void> {
    if (!this.newExp.role.trim() || !this.newExp.organization.trim() || !this.newExp.description.trim()) {
      this.toast.error('Role, organization, and description are required');
      return;
    }
    try {
      await this.profileService.addWorkExperience({
        role: this.newExp.role.trim(),
        organization: this.newExp.organization.trim(),
        startDate: this.newExp.startDate || new Date().toISOString().split('T')[0],
        endDate: this.newExp.endDate || undefined,
        description: this.newExp.description.trim()
      });
      this.newExp = { organization: '', role: '', startDate: '', endDate: '', description: '' };
      this.showAddExp = false;
      this.toast.success('Work experience added successfully!');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to add experience');
    }
  }

  async deleteExp(expId: string): Promise<void> {
    try {
      await this.profileService.deleteWorkExperience(expId);
      this.toast.success('Experience removed');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to remove experience');
    }
  }

  async downloadResume(): Promise<void> {
    if (!this.student().resumeUrl) return;
    this.downloadingResume.set(true);
    try {
      const signedUrl = await this.profileService.getResumeDownloadUrl();
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to generate resume download link');
    } finally {
      this.downloadingResume.set(false);
    }
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const allowedExt = ['pdf', 'doc', 'docx'];

    if (!allowedExt.includes(ext)) {
      this.toast.error('Only PDF, DOC, and DOCX files are allowed');
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.toast.error('Resume file size must be 5 MB or less');
      input.value = '';
      return;
    }

    try {
      await this.profileService.uploadResume(file);
      this.toast.success(`Resume uploaded: ${file.name}`);
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to upload resume');
    } finally {
      input.value = '';
    }
  }

  async removeResume(): Promise<void> {
    try {
      await this.profileService.deleteResume();
      this.toast.success('Resume deleted');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to delete resume');
    }
  }

  async onAvatarSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      this.toast.error('Only PNG, JPEG, and WebP images are allowed');
      input.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      this.toast.error('Avatar image must be 2 MB or less');
      input.value = '';
      return;
    }

    try {
      await this.profileService.uploadAvatar(file);
      this.toast.success('Profile photo updated');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to upload profile photo');
    } finally {
      input.value = '';
    }
  }

  async removeAvatar(): Promise<void> {
    try {
      await this.profileService.deleteAvatar();
      this.toast.success('Profile photo removed');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to remove profile photo');
    }
  }
}

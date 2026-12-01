import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ToastService } from '../../../../core/services/toast.service';
import { AuthService } from '../../../../core/auth/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div class="w-full max-w-2xl">
        <div class="text-center mb-8">
          <div class="inline-flex items-center gap-2 mb-3">
            <div class="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white text-lg">🎓</div>
            <span class="font-bold text-slate-900 text-xl font-heading">CampusConnect</span>
          </div>
          <h2 class="text-2xl font-bold text-slate-900 font-heading">Create your student account</h2>
          <p class="text-slate-500 text-sm mt-1">Join the campus placement portal</p>
        </div>

        <div class="card p-8">
          <form [formGroup]="registerForm" (ngSubmit)="onSubmit()" class="space-y-4">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="label">Full Name</label>
                <input 
                  formControlName="fullName" 
                  placeholder="e.g. Vedaang Sharma" 
                  class="input"
                  [ngClass]="{'border-red-400': registerForm.get('fullName')?.invalid && registerForm.get('fullName')?.touched}" />
                @if (registerForm.get('fullName')?.invalid && registerForm.get('fullName')?.touched) {
                  <p class="text-red-500 text-xs mt-1">Full name is required.</p>
                }
              </div>
              <div>
                <label class="label">University Email</label>
                <input 
                  formControlName="email" 
                  type="email" 
                  placeholder="name@university.edu.in" 
                  class="input"
                  [ngClass]="{'border-red-400': registerForm.get('email')?.invalid && registerForm.get('email')?.touched}" />
                @if (registerForm.get('email')?.invalid && registerForm.get('email')?.touched) {
                  <p class="text-red-500 text-xs mt-1">Please enter a valid university email.</p>
                }
              </div>
              <div>
                <label class="label">Student ID</label>
                <input 
                  formControlName="studentId" 
                  placeholder="e.g. 24CSA2BC172" 
                  class="input"
                  [ngClass]="{'border-red-400': registerForm.get('studentId')?.invalid && registerForm.get('studentId')?.touched}" />
                @if (registerForm.get('studentId')?.invalid && registerForm.get('studentId')?.touched) {
                  <p class="text-red-500 text-xs mt-1">Student ID / Roll number is required.</p>
                }
              </div>
              <div>
                <label class="label">Department</label>
                <select 
                  formControlName="department" 
                  class="input"
                  [ngClass]="{'border-red-400': registerForm.get('department')?.invalid && registerForm.get('department')?.touched}">
                  <option value="">Select department</option>
                  <option value="Computer Science">Computer Science</option>
                  <option value="Information Technology">Information Technology</option>
                  <option value="Electronics">Electronics</option>
                  <option value="Mechanical">Mechanical</option>
                </select>
                @if (registerForm.get('department')?.invalid && registerForm.get('department')?.touched) {
                  <p class="text-red-500 text-xs mt-1">Please select your department.</p>
                }
              </div>
              <div>
                <label class="label">Password</label>
                <input 
                  formControlName="password" 
                  type="password" 
                  placeholder="Min. 6 characters" 
                  class="input"
                  [ngClass]="{'border-red-400': registerForm.get('password')?.invalid && registerForm.get('password')?.touched}" />
                @if (registerForm.get('password')?.invalid && registerForm.get('password')?.touched) {
                  <p class="text-red-500 text-xs mt-1">Password must be at least 6 characters.</p>
                }
              </div>
              <div>
                <label class="label">Confirm Password</label>
                <input 
                  formControlName="confirmPassword" 
                  type="password" 
                  placeholder="Repeat password" 
                  class="input"
                  [ngClass]="{'border-red-400': registerForm.get('confirmPassword')?.invalid && registerForm.get('confirmPassword')?.touched}" />
                @if (registerForm.get('confirmPassword')?.invalid && registerForm.get('confirmPassword')?.touched) {
                  <p class="text-red-500 text-xs mt-1">Please confirm your password.</p>
                }
              </div>
            </div>

            <button 
              type="submit" 
              [disabled]="loading()"
              class="btn-primary w-full justify-center py-2.5 mt-2">
              @if (loading()) {
                <span>Creating account...</span>
              } @else {
                <span>Create Account →</span>
              }
            </button>
          </form>

          <p class="text-center text-sm text-slate-500 mt-5">
            Already have an account? 
            <a routerLink="/auth/login" class="text-indigo-600 hover:text-indigo-700 font-medium">Sign in</a>
          </p>
        </div>
      </div>
    </div>
  `
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  loading = signal<boolean>(false);

  registerForm = this.fb.group({
    fullName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    studentId: ['', Validators.required],
    department: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', Validators.required]
  });

  async onSubmit(): Promise<void> {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      this.toast.error('Please complete all required fields.');
      return;
    }

    const val = this.registerForm.value;
    if (val.password !== val.confirmPassword) {
      this.toast.error('Passwords do not match. Please re-enter your password.');
      return;
    }

    this.loading.set(true);
    try {
      await this.auth.register({
        name: val.fullName!.trim(),
        email: val.email!.trim(),
        rollNumber: val.studentId!.trim(),
        department: val.department!,
        password: val.password!
      });
    } finally {
      this.loading.set(false);
    }
  }
}

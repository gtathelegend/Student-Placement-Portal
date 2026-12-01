import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';

interface PlatformFeature {
  icon: string;
  title: string;
  description: string;
}

interface WorkflowStep {
  step: string;
  title: string;
  description: string;
}

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink, LucideAngularModule],
  template: `
    <div class="min-h-screen bg-[#F8FAFC] text-slate-900 font-body flex flex-col">
      <!-- 1. Navigation -->
      <header class="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <a routerLink="/" class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-lg bg-[#172554] flex items-center justify-center shadow-sm">
              <span class="font-bold text-white text-sm font-heading">CC</span>
            </div>
            <div class="leading-tight">
              <span class="font-bold text-[#172554] text-lg font-heading block">CampusConnect</span>
              <span class="text-[11px] text-slate-500 hidden sm:block">University Placement Portal</span>
            </div>
          </a>

          <!-- Desktop Navigation -->
          <nav class="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#home" class="hover:text-[#4F46E5] transition-colors">Home</a>
            <a href="#about" class="hover:text-[#4F46E5] transition-colors">About</a>
            <a href="#features" class="hover:text-[#4F46E5] transition-colors">Features</a>
            <a href="#contact" class="hover:text-[#4F46E5] transition-colors">Contact</a>
          </nav>

          <div class="hidden md:flex items-center gap-3">
            <a routerLink="/auth/login" class="px-4 py-2 text-sm font-semibold text-[#172554] hover:text-[#4F46E5] transition-colors">
              Login
            </a>
            <a routerLink="/auth/register" class="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#4F46E5] hover:bg-indigo-700 transition-colors shadow-sm">
              Sign Up
            </a>
          </div>

          <!-- Mobile Menu Button -->
          <button
            type="button"
            (click)="mobileMenuOpen.set(!mobileMenuOpen())"
            aria-label="Toggle navigation menu"
            class="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100">
            <lucide-icon [name]="mobileMenuOpen() ? 'x' : 'menu'" [size]="20"></lucide-icon>
          </button>
        </div>

        <!-- Mobile Navigation Drawer -->
        @if (mobileMenuOpen()) {
          <div class="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <a href="#home" (click)="mobileMenuOpen.set(false)" class="block py-1.5 text-sm font-medium text-slate-700 hover:text-[#4F46E5]">Home</a>
            <a href="#about" (click)="mobileMenuOpen.set(false)" class="block py-1.5 text-sm font-medium text-slate-700 hover:text-[#4F46E5]">About</a>
            <a href="#features" (click)="mobileMenuOpen.set(false)" class="block py-1.5 text-sm font-medium text-slate-700 hover:text-[#4F46E5]">Features</a>
            <a href="#contact" (click)="mobileMenuOpen.set(false)" class="block py-1.5 text-sm font-medium text-slate-700 hover:text-[#4F46E5]">Contact</a>
            <div class="pt-3 border-t border-slate-100 flex gap-3">
              <a routerLink="/auth/login" class="flex-1 text-center py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-800">Login</a>
              <a routerLink="/auth/register" class="flex-1 text-center py-2 rounded-lg bg-[#4F46E5] text-sm font-semibold text-white">Sign Up</a>
            </div>
          </div>
        }
      </header>

      <main class="flex-1">
        <!-- 2. Hero Section -->
        <section id="home" class="relative overflow-hidden bg-gradient-to-br from-[#172554] via-[#1E3A8A] to-[#4F46E5] text-white">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div class="lg:col-span-7 space-y-6">
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-medium text-indigo-100">
                <lucide-icon name="graduation-cap" [size]="14"></lucide-icon>
                <span>Vivekananda Global University Placement Ecosystem</span>
              </div>

              <h1 class="text-3xl sm:text-5xl font-bold font-heading leading-tight tracking-tight">
                Connecting Campus Talent with Career Opportunities
              </h1>

              <p class="text-base sm:text-lg text-indigo-100/90 max-w-2xl leading-relaxed">
                CampusConnect is a centralized university placement portal that brings students, recruiting companies, and placement administrators together—streamlining profiles, drive discovery, eligibility checks, applications, and interview coordination.
              </p>

              <div class="flex flex-wrap items-center gap-3 pt-2">
                <a routerLink="/auth/register" class="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white text-[#172554] font-semibold text-sm hover:bg-indigo-50 transition-colors shadow-sm">
                  <span>Get Started</span>
                  <lucide-icon name="arrow-right" [size]="16"></lucide-icon>
                </a>
                <a routerLink="/auth/login" class="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-white/30 bg-white/10 text-white font-semibold text-sm hover:bg-white/20 transition-colors">
                  <span>Sign In</span>
                </a>
              </div>
            </div>

            <!-- Portal Visual Card (No fabricated metrics) -->
            <div class="lg:col-span-5">
              <div class="rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-6 shadow-xl space-y-4">
                <div class="flex items-center justify-between border-b border-white/15 pb-3">
                  <div class="flex items-center gap-2.5">
                    <div class="w-8 h-8 rounded-lg bg-[#6366F1] flex items-center justify-center">
                      <lucide-icon name="briefcase" [size]="16" class="text-white"></lucide-icon>
                    </div>
                    <div>
                      <p class="text-sm font-semibold text-white">Centralized Placement Workflow</p>
                      <p class="text-xs text-indigo-200">Role-based portal for students &amp; staff</p>
                    </div>
                  </div>
                </div>

                <div class="space-y-3">
                  <div class="flex items-start gap-3 p-3 rounded-xl bg-white/10">
                    <lucide-icon name="user" [size]="16" class="text-indigo-200 mt-0.5 flex-shrink-0"></lucide-icon>
                    <div>
                      <p class="text-sm font-medium text-white">Verified Academic Profiles</p>
                      <p class="text-xs text-indigo-200">CGPA, skills, projects, certifications, and private resumes.</p>
                    </div>
                  </div>
                  <div class="flex items-start gap-3 p-3 rounded-xl bg-white/10">
                    <lucide-icon name="check-circle" [size]="16" class="text-indigo-200 mt-0.5 flex-shrink-0"></lucide-icon>
                    <div>
                      <p class="text-sm font-medium text-white">Eligibility-Aware Applications</p>
                      <p class="text-xs text-indigo-200">Transparent department, CGPA, and deadline checks per drive.</p>
                    </div>
                  </div>
                  <div class="flex items-start gap-3 p-3 rounded-xl bg-white/10">
                    <lucide-icon name="calendar" [size]="16" class="text-indigo-200 mt-0.5 flex-shrink-0"></lucide-icon>
                    <div>
                      <p class="text-sm font-medium text-white">End-to-End Interview Tracking</p>
                      <p class="text-xs text-indigo-200">Status history, interview schedules, and timely notifications.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- 3. About CampusConnect -->
        <section id="about" class="py-16 sm:py-20 bg-white border-b border-slate-200">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="max-w-3xl mb-12">
              <span class="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">About CampusConnect</span>
              <h2 class="text-2xl sm:text-3xl font-bold text-[#172554] font-heading mt-2">
                Replacing fragmented campus placement workflows with one unified platform
              </h2>
              <p class="text-slate-600 mt-4 leading-relaxed">
                Traditional university placement seasons often rely on scattered spreadsheets, messaging groups, and manual email threads—making it easy for students to miss deadlines and difficult for placement cells to track eligibility and interview stages.
              </p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div class="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6">
                <div class="w-10 h-10 rounded-lg bg-indigo-100 text-[#4F46E5] flex items-center justify-center mb-4">
                  <lucide-icon name="shield" [size]="20"></lucide-icon>
                </div>
                <h3 class="font-bold text-slate-900 font-heading text-base">Centralized &amp; Role-Secured</h3>
                <p class="text-sm text-slate-600 mt-2 leading-relaxed">
                  Built on Supabase Auth, PostgreSQL Row-Level Security, and a dedicated Express API so students, placement officers, and admins see only what belongs to their role.
                </p>
              </div>

              <div class="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6">
                <div class="w-10 h-10 rounded-lg bg-indigo-100 text-[#4F46E5] flex items-center justify-center mb-4">
                  <lucide-icon name="file-text" [size]="20"></lucide-icon>
                </div>
                <h3 class="font-bold text-slate-900 font-heading text-base">Structured Student Readiness</h3>
                <p class="text-sm text-slate-600 mt-2 leading-relaxed">
                  Students maintain academic records, categorized skills, projects, certifications, work experience, and private resumes in one persistent profile.
                </p>
              </div>

              <div class="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6">
                <div class="w-10 h-10 rounded-lg bg-indigo-100 text-[#4F46E5] flex items-center justify-center mb-4">
                  <lucide-icon name="building-2" [size]="20"></lucide-icon>
                </div>
                <h3 class="font-bold text-slate-900 font-heading text-base">Coordinated Recruitment</h3>
                <p class="text-sm text-slate-600 mt-2 leading-relaxed">
                  Placement officers and administrators coordinate company profiles, active placement drives, application shortlisting, interview rounds, and campus announcements.
                </p>
              </div>
            </div>
          </div>
        </section>

        <!-- 4. Platform Features -->
        <section id="features" class="py-16 sm:py-20 bg-[#F8FAFC]">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="max-w-2xl mb-12">
              <span class="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">Platform Features</span>
              <h2 class="text-2xl sm:text-3xl font-bold text-[#172554] font-heading mt-2">
                Everything needed to manage university placements
              </h2>
              <p class="text-slate-600 mt-3 text-sm sm:text-base">
                Every capability below is backed by persistent PostgreSQL tables, Express API endpoints, and role-enforced access control.
              </p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              @for (feature of features; track feature.title) {
                <div class="bg-white rounded-xl border border-slate-200 p-6 hover:shadow-card-hover transition-shadow">
                  <div class="w-10 h-10 rounded-lg bg-indigo-50 text-[#4F46E5] flex items-center justify-center mb-4">
                    <lucide-icon [name]="feature.icon" [size]="18"></lucide-icon>
                  </div>
                  <h3 class="font-bold text-slate-900 font-heading text-base">{{ feature.title }}</h3>
                  <p class="text-sm text-slate-600 mt-2 leading-relaxed">{{ feature.description }}</p>
                </div>
              }
            </div>
          </div>
        </section>

        <!-- 5. How the Portal Works -->
        <section class="py-16 sm:py-20 bg-white border-y border-slate-200">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="max-w-2xl mb-12">
              <span class="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">How It Works</span>
              <h2 class="text-2xl sm:text-3xl font-bold text-[#172554] font-heading mt-2">
                From registration to interview coordination
              </h2>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-5 gap-4">
              @for (item of studentJourney; track item.step) {
                <div class="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 flex flex-col">
                  <span class="text-xs font-bold text-[#4F46E5] bg-indigo-50 px-2.5 py-1 rounded-full self-start mb-3">
                    Step {{ item.step }}
                  </span>
                  <h3 class="font-bold text-slate-900 font-heading text-sm">{{ item.title }}</h3>
                  <p class="text-xs text-slate-600 mt-2 leading-relaxed">{{ item.description }}</p>
                </div>
              }
            </div>
          </div>
        </section>

        <!-- 6. User Roles -->
        <section class="py-16 sm:py-20 bg-[#F8FAFC]">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="max-w-2xl mb-12">
              <span class="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">Built for Every Stakeholder</span>
              <h2 class="text-2xl sm:text-3xl font-bold text-[#172554] font-heading mt-2">
                Clear responsibilities across the placement ecosystem
              </h2>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div class="bg-white rounded-xl border border-slate-200 p-6">
                <div class="flex items-center gap-3 mb-4">
                  <div class="w-10 h-10 rounded-lg bg-indigo-50 text-[#4F46E5] flex items-center justify-center">
                    <lucide-icon name="graduation-cap" [size]="20"></lucide-icon>
                  </div>
                  <h3 class="font-bold text-[#172554] font-heading text-lg">Students</h3>
                </div>
                <ul class="space-y-2.5 text-sm text-slate-600">
                  <li class="flex items-start gap-2"><lucide-icon name="check" [size]="15" class="text-[#4F46E5] mt-0.5 flex-shrink-0"></lucide-icon><span>Register with university email and verify account</span></li>
                  <li class="flex items-start gap-2"><lucide-icon name="check" [size]="15" class="text-[#4F46E5] mt-0.5 flex-shrink-0"></lucide-icon><span>Manage academics, skills, projects, certifications, and experience</span></li>
                  <li class="flex items-start gap-2"><lucide-icon name="check" [size]="15" class="text-[#4F46E5] mt-0.5 flex-shrink-0"></lucide-icon><span>Upload private PDF/DOCX resumes and profile photos</span></li>
                  <li class="flex items-start gap-2"><lucide-icon name="check" [size]="15" class="text-[#4F46E5] mt-0.5 flex-shrink-0"></lucide-icon><span>Filter drives, bookmark openings, apply, and track interviews</span></li>
                </ul>
              </div>

              <div class="bg-white rounded-xl border border-slate-200 p-6">
                <div class="flex items-center gap-3 mb-4">
                  <div class="w-10 h-10 rounded-lg bg-indigo-50 text-[#4F46E5] flex items-center justify-center">
                    <lucide-icon name="building-2" [size]="20"></lucide-icon>
                  </div>
                  <h3 class="font-bold text-[#172554] font-heading text-lg">Companies</h3>
                </div>
                <ul class="space-y-2.5 text-sm text-slate-600">
                  <li class="flex items-start gap-2"><lucide-icon name="check" [size]="15" class="text-[#4F46E5] mt-0.5 flex-shrink-0"></lucide-icon><span>Represented via verified company directory profiles and logos</span></li>
                  <li class="flex items-start gap-2"><lucide-icon name="check" [size]="15" class="text-[#4F46E5] mt-0.5 flex-shrink-0"></lucide-icon><span>Structured job drives with CTC, location, skills, and CGPA criteria</span></li>
                  <li class="flex items-start gap-2"><lucide-icon name="check" [size]="15" class="text-[#4F46E5] mt-0.5 flex-shrink-0"></lucide-icon><span>Private recruiter contact details restricted to placement staff</span></li>
                  <li class="flex items-start gap-2"><lucide-icon name="check" [size]="15" class="text-[#4F46E5] mt-0.5 flex-shrink-0"></lucide-icon><span>Multi-round interview scheduling coordinated with the placement cell</span></li>
                </ul>
              </div>

              <div class="bg-white rounded-xl border border-slate-200 p-6">
                <div class="flex items-center gap-3 mb-4">
                  <div class="w-10 h-10 rounded-lg bg-indigo-50 text-[#4F46E5] flex items-center justify-center">
                    <lucide-icon name="shield" [size]="20"></lucide-icon>
                  </div>
                  <h3 class="font-bold text-[#172554] font-heading text-lg">Placement Administrators</h3>
                </div>
                <ul class="space-y-2.5 text-sm text-slate-600">
                  <li class="flex items-start gap-2"><lucide-icon name="check" [size]="15" class="text-[#4F46E5] mt-0.5 flex-shrink-0"></lucide-icon><span>Manage student records and export CSV placement summaries</span></li>
                  <li class="flex items-start gap-2"><lucide-icon name="check" [size]="15" class="text-[#4F46E5] mt-0.5 flex-shrink-0"></lucide-icon><span>Publish placement drives, shortlist applicants, and update statuses in bulk</span></li>
                  <li class="flex items-start gap-2"><lucide-icon name="check" [size]="15" class="text-[#4F46E5] mt-0.5 flex-shrink-0"></lucide-icon><span>Schedule interviews, broadcast targeted announcements, and view reports</span></li>
                  <li class="flex items-start gap-2"><lucide-icon name="check" [size]="15" class="text-[#4F46E5] mt-0.5 flex-shrink-0"></lucide-icon><span>Configure university-wide eligibility rules (admin-only settings)</span></li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <!-- 7. Call to Action -->
        <section class="py-16 bg-[#172554] text-white">
          <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
            <h2 class="text-2xl sm:text-3xl font-bold font-heading">
              Ready to access CampusConnect?
            </h2>
            <p class="text-sm sm:text-base text-indigo-100 max-w-2xl mx-auto">
              Sign in with your existing university account or register as a student to build your placement profile and apply to active drives.
            </p>
            <div class="flex flex-wrap justify-center gap-3 pt-2">
              <a routerLink="/auth/register" class="px-6 py-3 rounded-lg bg-[#4F46E5] hover:bg-[#6366F1] text-white font-semibold text-sm transition-colors shadow-sm">
                Student Registration
              </a>
              <a routerLink="/auth/login" class="px-6 py-3 rounded-lg bg-white text-[#172554] hover:bg-indigo-50 font-semibold text-sm transition-colors">
                Login to Portal
              </a>
            </div>
          </div>
        </section>
      </main>

      <!-- 8. Footer -->
      <footer id="contact" class="bg-slate-900 text-slate-300 border-t border-slate-800">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div class="flex items-center gap-2.5 mb-3">
              <div class="w-8 h-8 rounded-lg bg-[#4F46E5] flex items-center justify-center">
                <span class="font-bold text-white text-xs font-heading">CC</span>
              </div>
              <span class="font-bold text-white text-base font-heading">CampusConnect</span>
            </div>
            <p class="text-xs text-slate-400 leading-relaxed max-w-sm">
              University Student Placement Portal for Vivekananda Global University — built with Angular 19, Express, TypeScript, and Supabase.
            </p>
          </div>

          <div>
            <h4 class="text-xs font-semibold uppercase tracking-wider text-white mb-3">Navigation</h4>
            <ul class="space-y-2 text-xs">
              <li><a href="#home" class="hover:text-white transition-colors">Home</a></li>
              <li><a href="#about" class="hover:text-white transition-colors">About</a></li>
              <li><a href="#features" class="hover:text-white transition-colors">Features</a></li>
              <li><a routerLink="/auth/login" class="hover:text-white transition-colors">Login</a></li>
              <li><a routerLink="/auth/register" class="hover:text-white transition-colors">Sign Up</a></li>
            </ul>
          </div>

          <div>
            <h4 class="text-xs font-semibold uppercase tracking-wider text-white mb-3">Project &amp; Contact</h4>
            <ul class="space-y-2 text-xs">
              <li>
                <a
                  href="https://github.com/gtathelegend/Student-Placement-Portal"
                  target="_blank"
                  rel="noreferrer"
                  class="inline-flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 transition-colors">
                  <lucide-icon name="external-link" [size]="12"></lucide-icon>
                  <span>GitHub Repository</span>
                </a>
              </li>
              <li class="text-slate-400">Vivekananda Global University Placement Cell</li>
            </ul>
          </div>
        </div>

        <div class="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
          &copy; {{ currentYear }} CampusConnect &mdash; University Student Placement Portal. All rights reserved.
        </div>
      </footer>
    </div>
  `
})
export class LandingComponent {
  readonly mobileMenuOpen = signal(false);
  readonly currentYear = new Date().getFullYear();

  readonly features: PlatformFeature[] = [
    {
      icon: 'user',
      title: 'Student Profiles & Completion',
      description: 'Maintain academic details, CGPA, semester, and automatic profile completion tracking.'
    },
    {
      icon: 'award',
      title: 'Skills, Projects & Experience',
      description: 'Showcase categorized technical skills, academic projects, certifications, and internships.'
    },
    {
      icon: 'file-text',
      title: 'Resume & Avatar Storage',
      description: 'Upload PDF/DOCX resumes to a private Supabase Storage bucket with short-lived signed download URLs.'
    },
    {
      icon: 'briefcase',
      title: 'Placement Drives & Bookmarks',
      description: 'Search, filter, and bookmark active recruitment drives with eligibility criteria and deadlines.'
    },
    {
      icon: 'building-2',
      title: 'Company Directory',
      description: 'Browse participating companies, industry domains, websites, headquarters, and open roles.'
    },
    {
      icon: 'check-circle',
      title: 'Applications & Status History',
      description: 'Submit applications with eligibility validation and track every status transition over time.'
    },
    {
      icon: 'calendar',
      title: 'Interview Management',
      description: 'View scheduled rounds, date, time, mode, venue or meeting links, and interviewer feedback.'
    },
    {
      icon: 'bell',
      title: 'Announcements & Notifications',
      description: 'Receive targeted placement cell announcements and application/interview alerts with unread counts.'
    },
    {
      icon: 'trending-up',
      title: 'Admin Operations & Reports',
      description: 'Manage students, companies, drives, bulk status updates, placement reports, and portal settings.'
    }
  ];

  readonly studentJourney: WorkflowStep[] = [
    {
      step: '01',
      title: 'Register & Verify',
      description: 'Create a student account with your university email and confirm your address.'
    },
    {
      step: '02',
      title: 'Complete Profile',
      description: 'Add academics, skills, projects, certifications, experience, and upload your resume.'
    },
    {
      step: '03',
      title: 'Explore Drives',
      description: 'Search and filter active placement drives and bookmark opportunities of interest.'
    },
    {
      step: '04',
      title: 'Check Eligibility & Apply',
      description: 'Review department, CGPA, and deadline requirements before submitting your application.'
    },
    {
      step: '05',
      title: 'Track Status & Interviews',
      description: 'Follow status updates, attend scheduled interview rounds, and read notifications.'
    }
  ];
}

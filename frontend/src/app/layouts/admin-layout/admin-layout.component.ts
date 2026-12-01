import { Component, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ClickOutsideDirective } from '../../shared/directives/click-outside.directive';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  adminOnly?: boolean;
}

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, ClickOutsideDirective],
  template: `
    <div class="flex h-screen bg-slate-50 overflow-hidden">
      <!-- Desktop Sidebar -->
      <aside 
        class="hidden lg:flex flex-col bg-white border-r border-slate-200 transition-all duration-300 relative flex-shrink-0 z-20"
        [ngClass]="isCollapsed() ? 'w-16' : 'w-64'">
        
        <!-- Logo -->
        <div class="flex items-center h-16 px-4 border-b border-slate-200 flex-shrink-0"
             [ngClass]="isCollapsed() ? 'justify-center' : 'gap-2.5'">
          <div class="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0 text-white font-bold text-sm">
            🏛️
          </div>
          @if (!isCollapsed()) {
            <div>
              <span class="font-bold text-slate-900 text-sm font-heading">CampusConnect</span>
              <p class="text-xs text-indigo-700 font-semibold leading-none mt-0.5">Admin Portal</p>
            </div>
          }
        </div>

        <!-- Navigation Links -->
        <nav class="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          @for (item of navItems(); track item.route) {
            <a 
              [routerLink]="item.route"
              routerLinkActive="sidebar-link-active"
              [routerLinkActiveOptions]="{ exact: false }"
              class="sidebar-link sidebar-link-inactive group relative"
              [ngClass]="isCollapsed() ? 'justify-center px-2' : ''"
              [title]="isCollapsed() ? item.label : ''">
              <span class="text-base flex-shrink-0">{{ item.icon }}</span>
              @if (!isCollapsed()) {
                <span class="text-sm">{{ item.label }}</span>
              }
            </a>
          }
        </nav>

        <!-- User Profile Card -->
        <div class="border-t border-slate-200 p-2">
          @if (!isCollapsed() && auth.currentUser(); as user) {
            <div class="flex items-center gap-3 p-2 mb-1 rounded-lg bg-indigo-50">
              <div class="w-8 h-8 rounded-full bg-indigo-200 flex items-center justify-center flex-shrink-0">
                <span class="text-xs font-bold text-indigo-900">{{ auth.userInitials() }}</span>
              </div>
              <div class="min-w-0">
                <p class="text-sm font-medium text-slate-900 truncate">{{ user.name }}</p>
                <p class="text-xs text-indigo-700 font-medium truncate capitalize">{{ roleLabel() }}</p>
              </div>
            </div>
          }
          <button 
            type="button"
            (click)="auth.logout()"
            class="sidebar-link sidebar-link-inactive w-full text-red-600 hover:bg-red-50 hover:text-red-700 border-0 bg-transparent"
            [ngClass]="isCollapsed() ? 'justify-center px-2' : ''">
            <span>🚪</span>
            @if (!isCollapsed()) {
              <span>Logout</span>
            }
          </button>
        </div>

        <!-- Collapse Toggle -->
        <button 
          type="button"
          (click)="toggleCollapse()"
          class="hidden lg:flex absolute -right-3 top-20 w-6 h-6 bg-white border border-slate-200 rounded-full items-center justify-center text-slate-500 hover:text-indigo-600 shadow-sm cursor-pointer">
          <span class="text-xs leading-none">{{ isCollapsed() ? '›' : '‹' }}</span>
        </button>
      </aside>

      <!-- Mobile Sidebar Overlay Drawer -->
      @if (mobileOpen()) {
        <div class="lg:hidden fixed inset-0 z-50 flex">
          <div class="fixed inset-0 bg-black/40" (click)="closeMobile()"></div>
          <div class="relative z-50 w-64 bg-white flex flex-col h-full shadow-modal">
            <div class="flex items-center justify-between h-16 px-4 border-b border-slate-200">
              <div class="flex items-center gap-2">
                <div class="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white">🏛️</div>
                <span class="font-bold text-slate-900 text-sm font-heading">CampusConnect</span>
              </div>
              <button (click)="closeMobile()" class="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg">✕</button>
            </div>
            <nav class="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
              @for (item of navItems(); track item.route) {
                <a [routerLink]="item.route" (click)="closeMobile()" routerLinkActive="sidebar-link-active" class="sidebar-link sidebar-link-inactive">
                  <span>{{ item.icon }}</span>
                  <span class="text-sm">{{ item.label }}</span>
                </a>
              }
            </nav>
            <div class="border-t border-slate-200 p-3">
              <button (click)="auth.logout()" class="sidebar-link w-full text-red-600 hover:bg-red-50">
                <span>🚪</span> Logout
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Main Shell Content -->
      <div class="flex flex-col flex-1 min-w-0 overflow-hidden">
        <!-- Topbar -->
        <header class="h-16 bg-white border-b border-slate-200 flex items-center px-4 gap-4 flex-shrink-0 sticky top-0 z-30">
          <button (click)="openMobile()" class="lg:hidden p-2 rounded-lg hover:bg-slate-100 text-slate-600">
            <span class="text-lg">☰</span>
          </button>
          
          <div>
            <h1 class="font-semibold text-slate-900 text-base font-heading">Admin Console</h1>
            <p class="text-xs text-slate-500 leading-none">CampusConnect · Placement Office</p>
          </div>

          <div class="flex-1"></div>

          <!-- User dropdown trigger -->
          <div class="relative" appClickOutside (clickOutside)="showProfileDropdown.set(false)">
            <button 
              type="button"
              (click)="toggleProfileDropdown()"
              class="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-100 transition-colors border-0 bg-transparent cursor-pointer">
              <div class="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                <span class="text-xs font-bold text-indigo-700">{{ auth.userInitials() }}</span>
              </div>
              <span class="hidden sm:block text-sm font-medium text-slate-700">{{ auth.currentUser()?.name }}</span>
              <span class="text-xs text-slate-400">▼</span>
            </button>

            @if (showProfileDropdown()) {
              <div class="absolute right-0 top-full mt-2 w-52 bg-white rounded-xl shadow-modal border border-slate-200 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
                <div class="px-4 py-3 border-b border-slate-100">
                  <p class="font-medium text-sm text-slate-900">{{ auth.currentUser()?.name }}</p>
                  <p class="text-xs text-slate-500 truncate">{{ auth.currentUser()?.email }}</p>
                </div>
                <div class="py-1">
                  @if (auth.userRole() === 'admin') {
                    <a routerLink="/admin/settings" (click)="showProfileDropdown.set(false)" class="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer no-underline">
                      <span>⚙️</span> System Settings
                    </a>
                  }
                  <div class="border-t border-slate-100 mt-1 pt-1">
                    <button (click)="auth.logout()" class="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 text-left border-0 bg-transparent cursor-pointer">
                      <span>🚪</span> Logout
                    </button>
                  </div>
                </div>
              </div>
            }
          </div>
        </header>

        <!-- Dynamic Content Outlet -->
        <main class="flex-1 overflow-y-auto p-4 lg:p-6">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `
})
export class AdminLayoutComponent {
  auth = inject(AuthService);
  isCollapsed = signal<boolean>(false);
  mobileOpen = signal<boolean>(false);
  showProfileDropdown = signal<boolean>(false);

  private readonly allNavItems: NavItem[] = [
    { label: 'Dashboard', route: '/admin/dashboard', icon: '📊' },
    { label: 'Students', route: '/admin/students', icon: '👥' },
    { label: 'Companies', route: '/admin/companies', icon: '🏢' },
    { label: 'Placement Drives', route: '/admin/placement-drives', icon: '💼' },
    { label: 'Applications', route: '/admin/applications', icon: '📄' },
    { label: 'Interviews', route: '/admin/interviews', icon: '📅' },
    { label: 'Announcements', route: '/admin/announcements', icon: '📢' },
    { label: 'Reports & Analytics', route: '/admin/reports', icon: '📈' },
    { label: 'Settings', route: '/admin/settings', icon: '⚙️', adminOnly: true },
  ];

  readonly navItems = computed(() => {
    const isAdmin = this.auth.userRole() === 'admin';
    return this.allNavItems.filter(item => !item.adminOnly || isAdmin);
  });

  readonly roleLabel = computed(() => {
    const role = this.auth.userRole();
    if (role === 'admin') return 'Administrator';
    if (role === 'placement_officer') return 'Placement Officer';
    return 'Staff Member';
  });

  toggleCollapse(): void {
    this.isCollapsed.update(v => !v);
  }

  toggleProfileDropdown(): void {
    this.showProfileDropdown.update(v => !v);
  }

  openMobile(): void {
    this.mobileOpen.set(true);
  }

  closeMobile(): void {
    this.mobileOpen.set(false);
  }
}

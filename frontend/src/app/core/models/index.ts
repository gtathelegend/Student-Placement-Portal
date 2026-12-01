export type UserRole = 'student' | 'admin' | 'placement_officer';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
}

export type PlacementStatus = 'not_placed' | 'applied' | 'shortlisted' | 'placed';

export interface Project {
  id: string;
  title: string;
  description: string;
  technologies: string[];
  link?: string;
}

export interface Certification {
  id: string;
  name: string;
  organization: string;
  issueDate: string;
  credentialUrl?: string;
}

export interface WorkExperience {
  id: string;
  organization: string;
  role: string;
  startDate: string;
  endDate?: string;
  description: string;
}

export interface Student {
  id: string;
  studentId: string;
  name: string;
  email: string;
  phone: string;
  dob: string;
  address: string;
  university: string;
  course: string;
  department: string;
  specialization: string;
  semester: number;
  cgpa: number;
  tenthPercent: number;
  twelfthPercent: number;
  graduationYear: number;
  skills: string[];
  programmingLanguages: string[];
  frameworks: string[];
  tools: string[];
  projects: Project[];
  certifications: Certification[];
  workExperience: WorkExperience[];
  resumeUrl?: string;
  profileCompletion: number;
  placementStatus: PlacementStatus;
  avatar?: string;
}

export interface Company {
  id: string;
  name: string;
  industry: string;
  description: string;
  website: string;
  headquarters: string;
  contactEmail: string;
  contactPerson: string;
  logo: string;
  logoUrl?: string;
  opportunitiesCount: number;
  placedStudents?: number;
  avgPackage?: number;
}

export type JobType = 'Full-time' | 'Internship' | 'Part-time' | 'Contract';

export interface ImportantDate {
  event: string;
  date: string;
}

export interface PlacementDrive {
  id: string;
  companyId: string;
  company: Company;
  jobTitle: string;
  jobDescription: string;
  responsibilities: string[];
  qualifications: string[];
  eligibleDepartments: string[];
  minCgpa: number;
  requiredSkills: string[];
  ctc: number; // in LPA
  location: string;
  jobType: JobType;
  applicationDeadline: string;
  openings: number;
  selectionProcess: string[];
  importantDates: ImportantDate[];
  isActive: boolean;
  isBookmarked?: boolean;
  hasApplied?: boolean;
  applicationsCount: number;
}

export type ApplicationStatus =
  | 'Applied'
  | 'Under Review'
  | 'Shortlisted'
  | 'Interview Scheduled'
  | 'Selected'
  | 'Rejected';

export interface ApplicationTimeline {
  stage: string;
  date?: string;
  status: 'completed' | 'current' | 'pending';
}

export interface Application {
  id: string;
  studentId: string;
  student?: Student;
  driveId: string;
  drive?: PlacementDrive;
  companyName: string;
  jobTitle: string;
  appliedDate: string;
  status: ApplicationStatus;
  lastUpdated: string;
  timeline: ApplicationTimeline[];
  notes?: string;
}

export type InterviewMode = 'Online' | 'In-person' | 'Hybrid';
export type InterviewStatus = 'Scheduled' | 'Completed' | 'Cancelled' | 'Rescheduled';

export interface Interview {
  id: string;
  applicationId: string;
  studentId: string;
  studentName: string;
  companyName: string;
  jobTitle: string;
  round: string;
  date: string;
  time: string;
  mode: InterviewMode;
  meetingLink?: string;
  venue?: string;
  status: InterviewStatus;
  feedback?: string;
}

export type NotificationCategory =
  | 'Announcement'
  | 'Application'
  | 'Interview'
  | 'Drive'
  | 'Deadline';

export interface Notification {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  isRead: boolean;
  createdAt: string;
  link?: string;
}

export type AnnouncementCategory = 'General' | 'Placement Drive' | 'Interview' | 'Important Notice';

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category: AnnouncementCategory;
  priority: 'High' | 'Medium' | 'Low';
  targetAudience: 'All' | 'Students' | 'Specific Department';
  publishedAt: string;
  author: string;
}

export interface AdminStats {
  totalStudents: number;
  activeCompanies: number;
  activeDrives: number;
  totalApplications: number;
  studentsPlaced: number;
  placementPercentage: number;
  avgPackage: number;
  highestPackage: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title?: string;
  message: string;
  duration?: number;
}

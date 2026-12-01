# CampusConnect: REST API Contract Specification

This document provides the definitive REST API specification for CampusConnect. Every endpoint maps directly to an active workflow in the Angular 19 frontend application.

Base URL: `/api/v1`

---

## 1. Authentication & Session

### 1.1 `POST /auth/login`
- **Description**: Authenticate user via email and password using Supabase Auth.
- **Access**: Public
- **Request Body**:
  ```json
  {
    "email": "vedaang.sharma@vgu.edu.in",
    "password": "Password123!"
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "dGhpcy1pcy1hLXJlZnJlc2gtdG9rZW4...",
    "user": {
      "id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
      "name": "Vedaang Sharma",
      "email": "vedaang.sharma@vgu.edu.in",
      "role": "student"
    }
  }
  ```
- **Error `401 Unauthorized`**: `{ "message": "Invalid email or password" }`

### 1.2 `POST /auth/register`
- **Description**: Register a new student account. (Role is strictly forced to `'student'`).
- **Access**: Public
- **Request Body**:
  ```json
  {
    "name": "Jane Doe",
    "email": "jane.doe@vgu.edu.in",
    "password": "SecurePassword123!",
    "studentId": "24CSA2BC999"
  }
  ```
- **Response `201 Created`**: `{ "token": "...", "user": { ... } }`

### 1.3 `POST /auth/refresh`
- **Description**: Exchange a valid refresh token for a new short-lived access JWT.
- **Access**: Public
- **Request Body**: `{ "refreshToken": "..." }`
- **Response `200 OK`**: `{ "token": "..." }`

### 1.4 `POST /auth/logout`
- **Description**: Invalidate active session.
- **Access**: Authenticated
- **Response `200 OK`**: `{ "message": "Logged out successfully" }`

### 1.5 `GET /auth/me`
- **Description**: Retrieve active profile and permissions.
- **Access**: Authenticated
- **Response `200 OK`**: Current user profile object.

---

## 2. Students & Profile

### 2.1 `GET /students`
- **Description**: Paginated student directory with search and academic filters.
- **Access**: Admin only
- **Query Parameters**:
  - `search` (string): Search by name, roll number, or email
  - `department` (string): Filter by department (e.g. `'Computer Science'`)
  - `year` (string): Filter by graduation year (e.g. `'2027'`)
  - `page` (integer): Page number (default: `1`)
  - `limit` (integer): Page size (default: `8`)
- **Response `200 OK`**:
  ```json
  {
    "data": [
      {
        "id": "s1",
        "studentId": "24CSA2BC172",
        "name": "Vedaang Sharma",
        "email": "vedaang.sharma@vgu.edu.in",
        "department": "Computer Science",
        "cgpa": 8.7,
        "placementStatus": "shortlisted",
        "graduationYear": 2027
      }
    ],
    "pagination": { "page": 1, "pageSize": 8, "totalItems": 48, "totalPages": 6 }
  }
  ```

### 2.2 `GET /students/:id`
- **Description**: Get full student record including skills, projects, certifications, experiences.
- **Access**: Admin OR Self (`auth.uid() = id`)
- **Response `200 OK`**: Complete Student model object.

### 2.3 `POST /students`
- **Description**: Admin creates and enrolls a new student record.
- **Access**: Admin only
- **Request Body**:
  ```json
  {
    "name": "Rahul Verma",
    "email": "rahul.v@vgu.ac.in",
    "studentId": "24CSA2BC201",
    "department": "Computer Science",
    "course": "BCA",
    "cgpa": 8.1,
    "graduationYear": 2027
  }
  ```
- **Response `201 Created`**: Newly created student object.

### 2.4 `PATCH /students/:id`
- **Description**: Update student profile (personal, academics, skills, projects).
- **Access**: Admin OR Self (`auth.uid() = id`)
- **Request Body**: Partial Student object (`name`, `phone`, `address`, `cgpa`, `skills`, `projects`, etc.).
- **Validation**: Any attempted mutation to `role` or unauthorized `placementStatus` is rejected with `403 Forbidden`.
- **Response `200 OK`**: Updated student object.

### 2.5 `POST /students/:id/resume`
- **Description**: Upload PDF/DOCX resume file to private Supabase Storage bucket.
- **Access**: Admin OR Self (`auth.uid() = id`)
- **Content-Type**: `multipart/form-data` (file field: `resume`)
- **Validation**: File size <= 5MB; mime-type: `application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`.
- **Response `200 OK`**: `{ "resumeUrl": "/resume/vedaang_sharma_resume.pdf" }`

### 2.6 `GET /students/export/csv`
- **Description**: Stream CSV file of filtered students.
- **Access**: Admin only
- **Response `200 OK`**: `text/csv` attachment (`students.csv`).

---

## 3. Companies & Recruiting Partners

### 3.1 `GET /companies`
- **Description**: List partner companies with industry filtering and live opportunities count.
- **Access**: Authenticated
- **Query Parameters**: `search` (string), `industry` (string)
- **Response `200 OK`**: Array of `Company` objects.

### 3.2 `GET /companies/:id`
- **Description**: Single company profile including associated active placement drives.
- **Access**: Authenticated
- **Response `200 OK`**: `{ "company": { ... }, "drives": [ ... ] }`

### 3.3 `POST /companies`
- **Description**: Create new recruiting company partner.
- **Access**: Admin only
- **Request Body**:
  ```json
  {
    "name": "NVIDIA",
    "industry": "Technology",
    "description": "Global pioneer in GPU-accelerated computing and AI.",
    "website": "https://nvidia.com",
    "headquarters": "Santa Clara, CA",
    "contactEmail": "campus-india@nvidia.com",
    "contactPerson": "Priya Nair, University Recruiting",
    "logo": "NV"
  }
  ```
- **Response `201 Created`**: Newly created company object.

### 3.4 `PUT /companies/:id`
- **Description**: Update company details.
- **Access**: Admin only
- **Response `200 OK`**: Updated company object.

### 3.5 `DELETE /companies/:id`
- **Description**: Delete or deactivate company.
- **Access**: Admin only
- **Business Rule**: If company has existing placement drives with student applications, deletion is rejected with `409 Conflict`. Use soft deactivation (`is_active = false`) instead.
- **Response `200 OK`**: `{ "message": "Company deleted successfully" }`

---

## 4. Placement Drives

### 4.1 `GET /drives`
- **Description**: List placement drives with search, department, job type, CGPA, and salary sorting.
- **Access**: Authenticated
- **Query Parameters**: `search`, `department`, `jobType`, `minCgpa`, `sort` (`'newest' | 'deadline' | 'package_desc' | 'package_asc'`)
- **Response `200 OK`**: Array of `PlacementDrive` objects.

### 4.2 `GET /drives/:id`
- **Description**: Single placement drive with company profile, eligibility criteria, and deadline countdown.
- **Access**: Authenticated
- **Response `200 OK`**: Single `PlacementDrive` object.

### 4.3 `POST /drives`
- **Description**: Post a new campus recruitment drive.
- **Access**: Admin only
- **Request Body**:
  ```json
  {
    "companyId": "c1",
    "jobTitle": "Software Development Engineer",
    "jobDescription": "Full stack web and distributed systems engineering.",
    "ctc": 18.5,
    "location": "Hyderabad",
    "jobType": "Full-time",
    "minCgpa": 7.5,
    "openings": 10,
    "applicationDeadline": "2026-12-15T23:59:59Z",
    "eligibleDepartments": ["Computer Science", "Information Technology"],
    "requiredSkills": ["TypeScript", "Node.js", "SQL"],
    "selectionProcess": ["Online Assessment", "Technical Interview", "HR Round"]
  }
  ```
- **Response `201 Created`**: Created drive object.

### 4.4 `PATCH /drives/:id`
- **Description**: Update drive details, dates, or eligibility.
- **Access**: Admin only
- **Response `200 OK`**: Updated drive object.

### 4.5 `DELETE /drives/:id`
- **Description**: Delete a placement drive.
- **Access**: Admin only
- **Business Rule**: Cannot delete drive if student applications exist (`409 Conflict`).
- **Response `200 OK`**: `{ "message": "Placement drive deleted" }`

### 4.6 `PATCH /drives/:id/toggle-active`
- **Description**: Toggle active status of a drive.
- **Access**: Admin only
- **Response `200 OK`**: `{ "id": "...", "isActive": false }`

### 4.7 `POST /drives/:id/bookmark`
- **Description**: Toggle bookmark for current authenticated student.
- **Access**: Student only
- **Response `200 OK`**: `{ "isBookmarked": true }`

---

## 5. Applications Management

### 5.1 `GET /applications`
- **Description**: Admin lists all student applications across all drives.
- **Access**: Admin only
- **Query Parameters**: `search`, `status`, `driveId`
- **Response `200 OK`**: Array of `AdminApplicationItem` objects.

### 5.2 `GET /applications/my`
- **Description**: Student lists their personal submitted applications.
- **Access**: Student only
- **Query Parameters**: `search`, `status`, `sort`
- **Response `200 OK`**: Array of student `Application` objects with status timeline.

### 5.3 `GET /applications/:id`
- **Description**: Retrieve application details with historical stages and notes.
- **Access**: Admin OR Application Owner (`student_id = auth.uid()`)
- **Response `200 OK`**: Single application detail object.

### 5.4 `POST /applications`
- **Description**: Student submits application to an open drive.
- **Access**: Student only
- **Request Body**: `{ "driveId": "d1" }`
- **Business Rule Validations**:
  1. Student cannot apply twice (`409 Conflict: Already applied to this drive`).
  2. Drive must be active and deadline in the future (`400 Bad Request: Application deadline has passed`).
  3. Student must meet minimum CGPA and department criteria (`403 Forbidden: Student does not meet drive eligibility criteria`).
- **Response `201 Created`**: Newly created application object.

### 5.5 `PATCH /applications/:id/status`
- **Description**: Admin updates application stage status.
- **Access**: Admin only
- **Request Body**:
  ```json
  {
    "status": "Shortlisted",
    "notes": "Qualified based on Online Assessment score"
  }
  ```
- **Side Effects**: Automatically creates record in `application_status_history` and triggers student notification.
- **Response `200 OK`**: Updated application object.

### 5.6 `PATCH /applications/bulk-status`
- **Description**: Admin updates status for multiple selected candidates simultaneously.
- **Access**: Admin only
- **Request Body**:
  ```json
  {
    "ids": ["app1", "app2", "app3"],
    "status": "Interview Scheduled"
  }
  ```
- **Response `200 OK`**: `{ "updatedCount": 3 }`

---

## 6. Interviews

### 6.1 `GET /interviews`
- **Description**: Admin monitors all scheduled and completed interview rounds.
- **Access**: Admin only
- **Query Parameters**: `status`, `date`
- **Response `200 OK`**: Array of `Interview` objects.

### 6.2 `GET /interviews/my`
- **Description**: Student lists upcoming and completed interview invitations.
- **Access**: Student only
- **Response `200 OK`**: Array of student `Interview` objects.

### 6.3 `POST /interviews`
- **Description**: Admin schedules a technical or HR interview round.
- **Access**: Admin only
- **Request Body**:
  ```json
  {
    "applicationId": "app1",
    "round": "Technical Round 1",
    "date": "2026-12-10",
    "time": "10:00 AM IST",
    "mode": "Online",
    "meetingLink": "https://meet.google.com/xyz-abc-def"
  }
  ```
- **Response `201 Created`**: Created interview object.

### 6.4 `PATCH /interviews/:id`
- **Description**: Update interview schedule, status (`'Completed'`, `'Cancelled'`), or feedback.
- **Access**: Admin only
- **Response `200 OK`**: Updated interview object.

---

## 7. Announcements & Notifications

### 7.1 `GET /announcements`
- **Description**: Retrieve placement cell notices relevant to student.
- **Access**: Authenticated
- **Response `200 OK`**: Array of `Announcement` objects.

### 7.2 `POST /announcements`
- **Description**: Admin publishes a placement announcement.
- **Access**: Admin only
- **Request Body**:
  ```json
  {
    "title": "Microsoft Campus Recruitment Schedule Announced",
    "content": "Shortlisted candidates must report to Seminar Hall 2 at 9:00 AM.",
    "category": "Placement Drive",
    "priority": "High",
    "targetAudience": "All"
  }
  ```
- **Side Effects**: Automatically generates student inbox notifications.
- **Response `201 Created`**: Created announcement object.

### 7.3 `PUT /announcements/:id`
- **Description**: Admin updates announcement content or priority.
- **Access**: Admin only
- **Response `200 OK`**: Updated announcement object.

### 7.4 `DELETE /announcements/:id`
- **Description**: Admin deletes an announcement.
- **Access**: Admin only
- **Response `200 OK`**: `{ "message": "Announcement deleted" }`

### 7.5 `GET /notifications`
- **Description**: Student fetches their notification inbox.
- **Access**: Student only
- **Query Parameters**: `category` (optional)
- **Response `200 OK`**: Array of `Notification` objects.

### 7.6 `PATCH /notifications/:id/read`
- **Description**: Mark a single notification as read.
- **Access**: Student only
- **Response `200 OK`**: `{ "id": "...", "isRead": true }`

### 7.7 `PATCH /notifications/read-all`
- **Description**: Mark all unread notifications as read.
- **Access**: Student only
- **Response `200 OK`**: `{ "message": "All notifications marked as read" }`

---

## 8. Reports, Analytics & System Settings

### 8.1 `GET /reports/admin-stats`
- **Description**: KPI metrics (students, active companies, active drives, applications, placed %, avg package, highest package).
- **Access**: Admin only
- **Response `200 OK`**: `AdminStats` object.

### 8.2 `GET /reports/department-placements`
- **Description**: Department-wise placement breakdown (total students, placed count, percentage).
- **Access**: Admin only
- **Response `200 OK`**: Array of `{ department, total, placed, percentage }`.

### 8.3 `GET /reports/monthly-trends`
- **Description**: Time-series monthly placement and application data for line charts.
- **Access**: Admin only
- **Response `200 OK`**: Array of `{ month, applications, placements }`.

### 8.4 `GET /reports/company-placements`
- **Description**: Company recruitment rankings with package LPA for bar charts.
- **Access**: Admin only
- **Response `200 OK`**: Array of `{ company, placements, package }`.

### 8.5 `GET /settings`
- **Description**: Retrieve university details, eligibility thresholds, and notification settings.
- **Access**: Admin only
- **Response `200 OK`**: Portal settings object.

### 8.6 `PUT /settings`
- **Description**: Update institutional placement configuration.
- **Access**: Admin only
- **Request Body**: Partial settings object (`minCgpa`, `maxBacklogs`, `allowMultipleOffers`, etc.).
- **Response `200 OK`**: Updated settings object.

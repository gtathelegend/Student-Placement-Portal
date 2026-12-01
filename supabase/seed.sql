-- ==============================================================================
-- CampusConnect: Development Seed Data
-- ENVIRONMENT: Development & Staging Only
-- NOTE: Do NOT execute in Production. All data herein is mock/sample data.
-- ==============================================================================

-- 1. Portal Settings (Singleton Initialization)
INSERT INTO public.portal_settings (
  id,
  university_name,
  location,
  website,
  placement_email,
  academic_year,
  min_cgpa,
  max_backlogs,
  placement_season_start,
  placement_season_end,
  allow_multiple_offers,
  send_email_on_application,
  send_email_on_shortlist,
  send_email_on_interview,
  send_sms_reminders,
  daily_digest
)
VALUES (
  1,
  'Vivekananda Global University',
  'Jaipur, Rajasthan',
  'https://vgu.ac.in',
  'placement@vgu.ac.in',
  '2026–27',
  6.00,
  0,
  '2026-11-01',
  '2027-04-30',
  FALSE,
  TRUE,
  TRUE,
  TRUE,
  FALSE,
  TRUE
)
ON CONFLICT (id) DO UPDATE SET
  university_name = EXCLUDED.university_name,
  academic_year = EXCLUDED.academic_year;

-- 2. Skills Reference Taxonomy
INSERT INTO public.skills (name, category)
VALUES
  -- Languages
  ('TypeScript', 'language'),
  ('JavaScript', 'language'),
  ('Python', 'language'),
  ('Java', 'language'),
  ('C++', 'language'),
  ('SQL', 'language'),
  ('HTML5/CSS3', 'language'),
  ('Go', 'language'),
  ('Rust', 'language'),
  
  -- Frameworks & Libraries
  ('Angular', 'framework'),
  ('React', 'framework'),
  ('Node.js', 'framework'),
  ('Express.js', 'framework'),
  ('NestJS', 'framework'),
  ('Tailwind CSS', 'framework'),
  ('Spring Boot', 'framework'),
  ('Django', 'framework'),
  ('FastAPI', 'framework'),
  
  -- Tools & Platforms
  ('Git & GitHub', 'tool'),
  ('Docker', 'tool'),
  ('Kubernetes', 'tool'),
  ('PostgreSQL', 'tool'),
  ('Supabase', 'tool'),
  ('AWS', 'tool'),
  ('Postman', 'tool'),
  ('Figma', 'tool'),
  ('Linux', 'tool'),
  
  -- Core Competencies
  ('Data Structures & Algorithms', 'skill'),
  ('Object-Oriented Programming', 'skill'),
  ('Database Management Systems', 'skill'),
  ('System Design', 'skill'),
  ('Computer Networks', 'skill'),
  ('Operating Systems', 'skill'),
  ('RESTful API Design', 'skill'),
  ('Agile / Scrum', 'skill')
ON CONFLICT (name) DO NOTHING;

-- 3. Recruiting Companies
INSERT INTO public.companies (
  id,
  name,
  industry,
  description,
  website,
  headquarters,
  contact_email,
  contact_person,
  logo,
  is_active
)
VALUES
  (
    'c1000000-0000-0000-0000-000000000001',
    'Google',
    'Technology',
    'Global technology leader specializing in internet-related services, search, cloud computing, artificial intelligence, and software.',
    'https://careers.google.com',
    'Mountain View, California',
    'university-recruiting@google.com',
    'Ananya Sen, Senior Campus Recruiter',
    'G',
    TRUE
  ),
  (
    'c1000000-0000-0000-0000-000000000002',
    'Microsoft',
    'Technology',
    'Multinational corporation producing computer software, consumer electronics, personal computers, and cloud computing platforms.',
    'https://careers.microsoft.com',
    'Redmond, Washington',
    'campus-in@microsoft.com',
    'Karan Malhotra, Talent Acquisition Lead',
    'MS',
    TRUE
  ),
  (
    'c1000000-0000-0000-0000-000000000003',
    'Amazon',
    'E-Commerce & Cloud',
    'Global e-commerce, cloud infrastructure (AWS), digital streaming, and artificial intelligence powerhouse.',
    'https://amazon.jobs',
    'Seattle, Washington',
    'university-ops@amazon.com',
    'Sneha Roy, University Recruiter',
    'AZ',
    TRUE
  ),
  (
    'c1000000-0000-0000-0000-000000000004',
    'Tata Consultancy Services',
    'IT Services',
    'Leading global IT services, consulting, and business solutions provider with vast enterprise operations worldwide.',
    'https://tcs.com/careers',
    'Mumbai, Maharashtra',
    'campus.hiring@tcs.com',
    'Rajeev Nambiar, HR Director',
    'TCS',
    TRUE
  ),
  (
    'c1000000-0000-0000-0000-000000000005',
    'Infosys',
    'IT Services',
    'Global leader in next-generation digital services and consulting, enabling clients across 56 countries to navigate their digital transformation.',
    'https://infosys.com/careers',
    'Bengaluru, Karnataka',
    'campus-connect@infosys.com',
    'Meera Krishnan, Lead Campus Programs',
    'INF',
    TRUE
  ),
  (
    'c1000000-0000-0000-0000-000000000006',
    'Wipro',
    'IT Services',
    'Prominent information technology, consulting, and business process services enterprise leveraging cognitive computing and cloud.',
    'https://wipro.com/careers',
    'Bengaluru, Karnataka',
    'campus.relations@wipro.com',
    'Siddharth Verma, Campus Lead',
    'WIP',
    TRUE
  )
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active;

-- 4. Placement Drives
INSERT INTO public.placement_drives (
  id,
  company_id,
  job_title,
  job_description,
  responsibilities,
  qualifications,
  eligible_departments,
  min_cgpa,
  required_skills,
  ctc,
  location,
  job_type,
  application_deadline,
  openings,
  selection_process,
  important_dates,
  is_active
)
VALUES
  (
    'd1000000-0000-0000-0000-000000000001',
    'c1000000-0000-0000-0000-000000000001',
    'Software Engineer – Early Career',
    'Join Google Engineering to build next-generation distributed systems, web services, and machine learning infrastructure impacting billions of global users.',
    ARRAY[
      'Design, develop, test, deploy, maintain, and enhance scalable software solutions.',
      'Collaborate with multidisciplinary engineering teams across continents.',
      'Optimize web and cloud services for maximum speed and scalability.'
    ],
    ARRAY[
      'BCA, B.Tech, or MCA graduating in 2027.',
      'Solid foundations in computer science, algorithms, and data structures.',
      'Experience in one or more general-purpose programming languages.'
    ],
    ARRAY['Computer Science', 'Information Technology'],
    7.50,
    ARRAY['TypeScript', 'Python', 'Data Structures & Algorithms', 'System Design'],
    32.00,
    'Bengaluru / Hyderabad',
    'Full-time',
    NOW() + INTERVAL '21 days',
    15,
    ARRAY['Online Coding Round (HackerEarth)', 'Technical Interview 1 (DSA)', 'Technical Interview 2 (System Design)', 'Googleyness & Leadership'],
    '[{"event": "Application Closes", "date": "2026-12-20"}, {"event": "Online Assessment", "date": "2026-12-22"}, {"event": "Final Interviews", "date": "2026-12-28"}]'::jsonb,
    TRUE
  ),
  (
    'd1000000-0000-0000-0000-000000000002',
    'c1000000-0000-0000-0000-000000000002',
    'Full Stack Software Engineer',
    'Develop high-throughput cloud microservices and responsive web applications on Microsoft Azure and modern web stacks.',
    ARRAY[
      'Build end-to-end full stack web platforms using modern TypeScript and cloud native patterns.',
      'Ensure high standards of software quality through automated CI/CD and comprehensive unit testing.'
    ],
    ARRAY[
      'Graduating batch of 2027.',
      'Strong grasp of web development (TypeScript, Angular/React, Node.js).',
      'No active academic backlogs.'
    ],
    ARRAY['Computer Science', 'Information Technology', 'Electronics'],
    7.00,
    ARRAY['TypeScript', 'Angular', 'Node.js', 'PostgreSQL', 'Docker'],
    28.00,
    'Hyderabad / Noida',
    'Full-time',
    NOW() + INTERVAL '14 days',
    20,
    ARRAY['Online Assessment', 'Technical Round 1', 'Technical Round 2', 'AA (As-Appropriate) Interview'],
    '[{"event": "Registration Deadline", "date": "2026-12-14"}, {"event": "Codility Round", "date": "2026-12-16"}]'::jsonb,
    TRUE
  ),
  (
    'd1000000-0000-0000-0000-000000000003',
    'c1000000-0000-0000-0000-000000000003',
    'Cloud Support Associate',
    'Work alongside AWS solutions architects and customers troubleshooting complex cloud infrastructure, containers, and serverless environments.',
    ARRAY[
      'Troubleshoot cloud deployments, networking, and virtualization issues.',
      'Author technical runbooks and automate operational workflows.'
    ],
    ARRAY[
      'Bachelor degree in Computer Applications or Technology.',
      'Proficiency in Linux, networking, and script automation.'
    ],
    ARRAY['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil'],
    6.50,
    ARRAY['Linux', 'AWS', 'Python', 'Computer Networks'],
    16.00,
    'Bengaluru',
    'Full-time',
    NOW() + INTERVAL '10 days',
    25,
    ARRAY['Aptitude & Technical Assessment', 'Technical Interview', 'Managerial Interview'],
    '[{"event": "Deadline", "date": "2026-12-10"}]'::jsonb,
    TRUE
  ),
  (
    'd1000000-0000-0000-0000-000000000004',
    'c1000000-0000-0000-0000-000000000004',
    'Assistant System Engineer (Digital & Ninja)',
    'Enterprise scale application development, cloud modernization, data engineering, and business technology consulting.',
    ARRAY[
      'Implement enterprise software modules according to functional specifications.',
      'Participate in code reviews, bug fixes, and performance tuning.'
    ],
    ARRAY[
      'Graduating in 2027.',
      'Minimum 60% or 6.0 CGPA throughout 10th, 12th, and Degree.'
    ],
    ARRAY['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil'],
    6.00,
    ARRAY['Java', 'SQL', 'Object-Oriented Programming', 'HTML5/CSS3'],
    7.50,
    'Pan India',
    'Full-time',
    NOW() + INTERVAL '30 days',
    100,
    ARRAY['TCS NQT (National Qualifier Test)', 'Technical Interview', 'HR Interview'],
    '[{"event": "NQT Exam", "date": "2027-01-05"}]'::jsonb,
    TRUE
  )
ON CONFLICT (id) DO NOTHING;

-- 5. Broadcast Announcements
INSERT INTO public.announcements (
  id,
  title,
  content,
  category,
  priority,
  target_audience,
  department,
  published_at,
  author
)
VALUES
  (
    'a1000000-0000-0000-0000-000000000001',
    'Annual Campus Recruitment Season 2026–27 Commences',
    'The University Central Placement Cell is pleased to announce the formal launch of the 2026–27 Placement Season. All pre-final year students are requested to complete their profile information, upload verified resumes, and keep check on drive notifications.',
    'General',
    'High',
    'All',
    NULL,
    NOW() - INTERVAL '5 days',
    'Dr. Rajan Mishra, Dean – Placement Cell'
  ),
  (
    'a1000000-0000-0000-0000-000000000002',
    'Google Campus Drive: Shortlisting Guidelines',
    'Candidates applying for Google Software Engineer positions must ensure their profiles demonstrate at least 3 verified technical skills and a minimum CGPA of 7.50. The online assessment link will be dispatched via registered university email.',
    'Placement Drive',
    'High',
    'Students',
    'Computer Science',
    NOW() - INTERVAL '2 days',
    'Placement Office Technical Committee'
  ),
  (
    'a1000000-0000-0000-0000-000000000003',
    'Resume Building & Technical Interview Masterclass',
    'A special industry prep session on System Design, Data Structures, and behavioral interviews will be conducted in the University Auditorium this Saturday from 10:00 AM to 1:00 PM.',
    'Important Notice',
    'Medium',
    'All',
    NULL,
    NOW() - INTERVAL '1 day',
    'Training & Placement Officer'
  )
ON CONFLICT (id) DO NOTHING;

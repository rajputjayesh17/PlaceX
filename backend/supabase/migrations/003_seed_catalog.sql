-- PlacementIQ / PlaceX — 003 Starter Catalog Seed (Skills, Companies, Roles, Salary, Assessments, Resources)

INSERT INTO public.skills (slug, name, category, default_target_level, is_core)
VALUES
  ('arrays-hashing', 'Arrays, Strings & Hashing', 'DSA & Algorithms', 85, true),
  ('trees-graphs', 'Trees, Graphs & BFS/DFS', 'DSA & Algorithms', 85, true),
  ('dynamic-programming', 'Dynamic Programming', 'DSA & Algorithms', 80, true),
  ('react-typescript', 'React & TypeScript Architecture', 'Frontend', 85, true),
  ('rest-express-auth', 'REST APIs, Auth & Express', 'Backend & Systems', 85, true),
  ('distributed-caching', 'Distributed Caching & Queues', 'Backend & Systems', 78, true),
  ('postgresql-indexing', 'PostgreSQL & Query Indexing', 'Databases & Cloud', 82, true),
  ('os-concurrency', 'OS, Concurrency & Locking', 'CS Fundamentals', 78, true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.companies (name, slug, tier, location, hiring_status, difficulty, overview)
VALUES
  ('Razorpay', 'razorpay', 'Fintech', 'Bengaluru', 'Actively Hiring', 'High', 'Payments infrastructure company emphasizing API idempotency and SQL integrity.'),
  ('Postman', 'postman', 'High-Growth Product', 'Bengaluru', 'Actively Hiring', 'High', 'API platform valuing HTTP internals, TypeScript architecture, and developer ergonomics.'),
  ('Atlassian', 'atlassian', 'Enterprise SaaS', 'Bengaluru / Remote', 'Upcoming Drive', 'Very High', 'Collaboration SaaS testing modular code design and engineering values.')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.learning_resources (title, category, resource_type, url, difficulty, estimated_hours)
VALUES
  ('PostgreSQL Indexing & EXPLAIN Deep Dive', 'Databases & Cloud', 'Documentation', 'https://www.postgresql.org/docs/current/indexes.html', 'Intermediate', 4.0),
  ('Dynamic Programming Patterns Guide', 'DSA & Algorithms', 'Workbook', 'https://cp-algorithms.com/dynamic_programming/intro-to-dp.html', 'Intermediate', 8.0),
  ('Designing Data-Intensive Caching Layers', 'Backend & Systems', 'Guide', 'https://redis.io/docs/latest/develop/use/patterns/', 'Intermediate', 5.0)
ON CONFLICT DO NOTHING;

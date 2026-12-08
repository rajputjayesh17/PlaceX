-- PlacementIQ / PlaceX — 007 Seed Original 12-Category Assessment & Coding Question Bank
-- Independently authored practice assessments (not official company tests).

INSERT INTO public.assessments (id, title, category, topic, difficulty, duration_minutes, max_score, assessment_type, is_practice_simulation, simulation_label, is_published)
VALUES
  ('10000000-0000-4000-8000-000000000001', 'Array Prefix & Hash Map Patterns', 'Data Structures and Algorithms', 'Subarrays & Hashing', 'Intermediate', 35, 100, 'mixed', false, null, true),
  ('10000000-0000-4000-8000-000000000002', 'Python Data Structures & Iteration Lab', 'Python', 'Dictionaries, Generators & Mutability', 'Beginner', 25, 100, 'mixed', false, null, true),
  ('10000000-0000-4000-8000-000000000003', 'C Pointers, Memory & Array Rotation', 'C', 'Memory Safety & In-Place Algorithms', 'Intermediate', 30, 100, 'mixed', false, null, true),
  ('10000000-0000-4000-8000-000000000004', 'C++ STL, RAII & Balanced Brackets', 'C++', 'Stacks, Smart Pointers & Move Semantics', 'Intermediate', 30, 100, 'mixed', false, null, true),
  ('10000000-0000-4000-8000-000000000005', 'JavaScript Event Loop, Async & Deduplication', 'JavaScript', 'Closures, Microtasks & Array Transforms', 'Intermediate', 25, 100, 'mixed', false, null, true),
  ('10000000-0000-4000-8000-000000000006', 'SQL Indexing, ACID & Window Functions', 'SQL and DBMS', 'PostgreSQL Query Tuning & Transactions', 'Intermediate', 20, 100, 'mcq', false, null, true),
  ('10000000-0000-4000-8000-000000000007', 'Object-Oriented Design & SOLID Principles', 'Object-Oriented Programming', 'Abstraction, SOLID & Composition', 'Beginner', 15, 100, 'mcq', false, null, true),
  ('10000000-0000-4000-8000-000000000008', 'Operating Systems: Scheduling, Locks & Memory', 'Operating Systems', 'Deadlocks, Virtual Memory & Threads', 'Intermediate', 20, 100, 'mcq', false, null, true),
  ('10000000-0000-4000-8000-000000000009', 'Computer Networks: HTTP, TCP & TLS', 'Computer Networks', 'Transport Reliability & Web Protocols', 'Intermediate', 20, 100, 'mcq', false, null, true),
  ('10000000-0000-4000-8000-000000000010', 'Quantitative Aptitude Sprint', 'Aptitude', 'Probability, Ratios & Work Rate', 'Beginner', 15, 100, 'mcq', false, null, true),
  ('10000000-0000-4000-8000-000000000011', 'Logical Reasoning & Constraint Deduction', 'Logical reasoning', 'Scheduling & Syllogisms', 'Intermediate', 15, 100, 'mcq', false, null, true),
  ('10000000-0000-4000-8000-000000000012', 'Debugging Lab: Binary Search & Off-By-One Bugs', 'Debugging', 'Boundary Conditions & Loop Invariants', 'Advanced', 30, 100, 'debugging', true, 'Independent Practice Simulation — Authored by PlaceX; not an official company hiring test', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, assessment_id, question_type, topic, difficulty, prompt, options, correct_option_index,
  explanation, input_format, output_format, constraints_text, examples_json,
  sample_test_cases_json, hidden_test_cases_json, points, order_index
)
VALUES
  (
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'coding',
    'Prefix Sums & Hashing',
    'Intermediate',
    'Given an integer array nums and an integer target k, return the total number of contiguous subarrays whose sum equals k.',
    NULL,
    NULL,
    'Track prefixSum counts in a hash map seeded with {0: 1}; add freq[prefixSum - k] at each index.',
    'Line 1: space-separated integers n and k. Line 2: n space-separated integers.',
    'Single integer representing the count of valid contiguous subarrays.',
    '1 <= n <= 20000, -1000 <= nums[i] <= 1000',
    '[{"input":"3 2\n1 1 1","output":"2","explanation":"Subarrays [1,1] at indices (0..1) and (1..2) sum to 2."}]'::jsonb,
    '[{"stdin":"3 2\n1 1 1\n","expectedOutput":"2"},{"stdin":"3 3\n1 2 3\n","expectedOutput":"2"}]'::jsonb,
    '[{"stdin":"5 0\n1 -1 1 -1 0\n","expectedOutput":"6"},{"stdin":"4 -2\n-1 -1 1 -2\n","expectedOutput":"3"}]'::jsonb,
    60,
    1
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    'mcq',
    'Complexity Analysis',
    'Beginner',
    'Why does sliding window fail directly when counting subarrays with negative numbers summing to k?',
    '["Prefix sums become strictly monotonic","Expanding or shrinking the window does not monotonically increase or decrease the window sum","Arrays cannot hold negative integers in O(n)","Hash maps require sorted inputs"]'::jsonb,
    1,
    'Negative numbers break monotonicity, so prefix sum + hash map is required for O(n) exact counting.',
    '',
    '',
    '',
    '[]'::jsonb,
    '[]'::jsonb,
    '[]'::jsonb,
    40,
    2
  ),
  (
    '20000000-0000-4000-8000-000000000023',
    '10000000-0000-4000-8000-000000000012',
    'debugging',
    'Lower-Bound Binary Search Bug',
    'Advanced',
    'The starter code attempts to find the FIRST index of target in a sorted array (or -1 if missing), but fails on duplicates and single-element arrays. Fix the bug.',
    NULL,
    NULL,
    'Use while (lo <= hi) and on arr[mid] == target save ans = mid and continue searching left via hi = mid - 1.',
    'Line 1: n and target. Line 2: n sorted integers.',
    '0-based index of first occurrence or -1.',
    '1 <= n <= 10000',
    '[{"input":"5 4\n1 4 4 4 9","output":"1","explanation":"First 4 sits at index 1."}]'::jsonb,
    '[{"stdin":"5 4\n1 4 4 4 9\n","expectedOutput":"1"},{"stdin":"1 7\n7\n","expectedOutput":"0"}]'::jsonb,
    '[{"stdin":"6 2\n2 2 2 2 2 2\n","expectedOutput":"0"},{"stdin":"3 10\n1 2 3\n","expectedOutput":"-1"}]'::jsonb,
    100,
    1
  )
ON CONFLICT (id) DO NOTHING;

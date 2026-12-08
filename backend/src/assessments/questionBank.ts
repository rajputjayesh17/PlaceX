export const ASSESSMENT_CATEGORIES = [
  'Data Structures and Algorithms',
  'Python',
  'C',
  'C++',
  'JavaScript',
  'SQL and DBMS',
  'Object-Oriented Programming',
  'Operating Systems',
  'Computer Networks',
  'Aptitude',
  'Logical reasoning',
  'Debugging',
] as const;

export type AssessmentCategory = (typeof ASSESSMENT_CATEGORIES)[number];
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface CodingExample {
  input: string;
  output: string;
  explanation: string;
}

export interface QuestionSpec {
  id: string;
  questionType: 'mcq' | 'coding' | 'debugging';
  topic: string;
  difficulty: DifficultyLevel;
  prompt: string;
  options?: string[];
  correctOptionIndex?: number;
  explanation: string;
  inputFormat?: string;
  outputFormat?: string;
  constraintsText?: string;
  examples?: CodingExample[];
  starterCode?: Partial<Record<'python' | 'c' | 'cpp' | 'javascript', string>>;
  sampleTestCases?: { stdin: string; expectedOutput: string }[];
  hiddenTestCases?: { stdin: string; expectedOutput: string }[];
  timeLimitSeconds?: number;
  memoryLimitKb?: number;
  points: number;
}

export interface AssessmentBlueprint {
  id: string;
  title: string;
  category: AssessmentCategory;
  topic: string;
  difficulty: DifficultyLevel;
  durationMinutes: number;
  assessmentType: 'mcq' | 'coding' | 'mixed' | 'debugging';
  isPracticeSimulation: boolean;
  simulationLabel?: string;
  questions: QuestionSpec[];
}

export const ORIGINAL_ASSESSMENT_BANK: AssessmentBlueprint[] = [
  {
    id: '10000000-0000-4000-8000-000000000001',
    title: 'Array Prefix & Hash Map Patterns',
    category: 'Data Structures and Algorithms',
    topic: 'Subarrays & Hashing',
    difficulty: 'Intermediate',
    durationMinutes: 35,
    assessmentType: 'mixed',
    isPracticeSimulation: false,
    questions: [
      {
        id: '20000000-0000-4000-8000-000000000001',
        questionType: 'coding',
        topic: 'Prefix Sums & Hashing',
        difficulty: 'Intermediate',
        prompt:
          'Given an integer array nums and an integer target k, return the total number of contiguous subarrays whose sum equals k.',
        inputFormat: 'Line 1: space-separated integers n and k. Line 2: n space-separated integers.',
        outputFormat: 'Single integer representing the count of valid contiguous subarrays.',
        constraintsText: '1 <= n <= 20000, -1000 <= nums[i] <= 1000, -10^7 <= k <= 10^7',
        examples: [
          { input: '3 2\n1 1 1', output: '2', explanation: 'Subarrays [1,1] at indices (0..1) and (1..2) sum to 2.' },
          { input: '3 3\n1 2 3', output: '2', explanation: 'Subarrays [1,2] and [3] sum to 3.' },
        ],
        starterCode: {
          python: "import sys\n\ndef count_subarrays(nums, k):\n    # TODO: use prefix sum frequency map\n    return 0\n\ndata = sys.stdin.read().strip().split()\nif data:\n    n, k = int(data[0]), int(data[1])\n    nums = list(map(int, data[2:2+n]))\n    print(count_subarrays(nums, k))\n",
          javascript: "const fs = require('fs');\nfunction countSubarrays(nums, k) {\n  // TODO: implement O(n) prefix sum map\n  return 0;\n}\nconst tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nif (tokens.length >= 2) {\n  const [n, k, ...rest] = tokens;\n  console.log(countSubarrays(rest.slice(0, n), k));\n}\n",
          cpp: "#include <iostream>\n#include <vector>\n#include <unordered_map>\nusing namespace std;\n\nint main() {\n    int n; long long k;\n    if (!(cin >> n >> k)) return 0;\n    vector<long long> nums(n);\n    for (int i = 0; i < n; ++i) cin >> nums[i];\n    // TODO: compute prefix sum counts\n    cout << 0 << endl;\n    return 0;\n}\n",
          c: "#include <stdio.h>\nint main(void) {\n    int n; long long k;\n    if (scanf(\"%d %lld\", &n, &k) != 2) return 0;\n    // TODO: implement subarray count\n    printf(\"0\\n\");\n    return 0;\n}\n",
        },
        sampleTestCases: [
          { stdin: '3 2\n1 1 1\n', expectedOutput: '2' },
          { stdin: '3 3\n1 2 3\n', expectedOutput: '2' },
        ],
        hiddenTestCases: [
          { stdin: '5 0\n1 -1 1 -1 0\n', expectedOutput: '6' },
          { stdin: '4 -2\n-1 -1 1 -2\n', expectedOutput: '3' },
          { stdin: '1 5\n5\n', expectedOutput: '1' },
        ],
        timeLimitSeconds: 2,
        memoryLimitKb: 128000,
        explanation: 'Track prefixSum counts in a hash map seeded with {0: 1}; add freq[prefixSum - k] at each index.',
        points: 60,
      },
      {
        id: '20000000-0000-4000-8000-000000000002',
        questionType: 'mcq',
        topic: 'Complexity Analysis',
        difficulty: 'Beginner',
        prompt: 'Why does sliding window fail directly when counting subarrays with negative numbers summing to k?',
        options: [
          'Prefix sums become strictly monotonic',
          'Expanding or shrinking the window does not monotonically increase or decrease the window sum',
          'Arrays cannot hold negative integers in O(n)',
          'Hash maps require sorted inputs',
        ],
        correctOptionIndex: 1,
        explanation: 'Negative numbers break monotonicity, so prefix sum + hash map is required for O(n) exact counting.',
        points: 40,
      },
    ],
  },
  {
    id: '10000000-0000-4000-8000-000000000002',
    title: 'Python Data Structures & Iteration Lab',
    category: 'Python',
    topic: 'Dictionaries, Generators & Mutability',
    difficulty: 'Beginner',
    durationMinutes: 25,
    assessmentType: 'mixed',
    isPracticeSimulation: false,
    questions: [
      {
        id: '20000000-0000-4000-8000-000000000003',
        questionType: 'coding',
        topic: 'String Frequency',
        difficulty: 'Beginner',
        prompt: 'Given two lowercase strings s and t on separate lines, print YES if they are anagrams and NO otherwise.',
        inputFormat: 'Line 1: string s. Line 2: string t.',
        outputFormat: 'YES or NO',
        constraintsText: '1 <= len(s), len(t) <= 50000',
        examples: [{ input: 'listen\nsilent', output: 'YES', explanation: 'Identical character counts.' }],
        starterCode: {
          python: "import sys\nlines = sys.stdin.read().splitlines()\nif len(lines) >= 2:\n    s, t = lines[0].strip(), lines[1].strip()\n    # TODO: check character counts\n    print('NO')\n",
          javascript: "const fs = require('fs');\nconst [s = '', t = ''] = fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/);\n// TODO: check anagram\nconsole.log('NO');\n",
        },
        sampleTestCases: [
          { stdin: 'listen\nsilent\n', expectedOutput: 'YES' },
          { stdin: 'rat\ncar\n', expectedOutput: 'NO' },
        ],
        hiddenTestCases: [
          { stdin: 'anagram\nnagaram\n', expectedOutput: 'YES' },
          { stdin: 'aabb\nab\n', expectedOutput: 'NO' },
        ],
        explanation: 'Compare collections.Counter(s) == collections.Counter(t) in O(n) time.',
        points: 60,
      },
      {
        id: '20000000-0000-4000-8000-000000000004',
        questionType: 'mcq',
        topic: 'Default Mutable Arguments',
        difficulty: 'Intermediate',
        prompt: 'What happens in Python when a function uses `def add_item(x, bucket=[]): bucket.append(x); return bucket`?',
        options: [
          'A fresh empty list is created on every call',
          'The same default list object is shared across calls that omit `bucket`',
          'Python raises a SyntaxError at import time',
          'The list is garbage collected immediately after return',
        ],
        correctOptionIndex: 1,
        explanation: 'Default argument objects are evaluated once at function definition time, not per invocation.',
        points: 40,
      },
    ],
  },
  {
    id: '10000000-0000-4000-8000-000000000003',
    title: 'C Pointers, Memory & Array Rotation',
    category: 'C',
    topic: 'Memory Safety & In-Place Algorithms',
    difficulty: 'Intermediate',
    durationMinutes: 30,
    assessmentType: 'mixed',
    isPracticeSimulation: false,
    questions: [
      {
        id: '20000000-0000-4000-8000-000000000005',
        questionType: 'coding',
        topic: 'In-Place Array Rotation',
        difficulty: 'Intermediate',
        prompt: 'Rotate an array of n integers right by k steps in O(n) time and print the resulting elements space-separated.',
        inputFormat: 'Line 1: n and k. Line 2: n integers.',
        outputFormat: 'n space-separated integers after right rotation.',
        constraintsText: '1 <= n <= 10000, 0 <= k <= 10^9',
        examples: [{ input: '5 2\n1 2 3 4 5', output: '4 5 1 2 3', explanation: 'Last 2 elements wrap to front.' }],
        starterCode: {
          c: "#include <stdio.h>\nint main(void) {\n    int n; long long k;\n    if (scanf(\"%d %lld\", &n, &k) != 2) return 0;\n    // TODO: read array, normalize k %= n, reverse 3 times\n    return 0;\n}\n",
          cpp: "#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\nint main() {\n    int n; long long k;\n    if (!(cin >> n >> k)) return 0;\n    // TODO: rotate right\n    return 0;\n}\n",
          python: "import sys\ndata = list(map(int, sys.stdin.read().split()))\nif data:\n    n, k = data[0], data[1] % data[0]\n    arr = data[2:2+n]\n    # TODO: print rotated array\n",
        },
        sampleTestCases: [{ stdin: '5 2\n1 2 3 4 5\n', expectedOutput: '4 5 1 2 3' }],
        hiddenTestCases: [
          { stdin: '4 6\n10 20 30 40\n', expectedOutput: '30 40 10 20' },
          { stdin: '3 0\n7 8 9\n', expectedOutput: '7 8 9' },
        ],
        explanation: 'Reduce k = k % n, then reverse [0..n-1], [0..k-1], and [k..n-1].',
        points: 60,
      },
      {
        id: '20000000-0000-4000-8000-000000000006',
        questionType: 'mcq',
        topic: 'Dangling Pointers',
        difficulty: 'Intermediate',
        prompt: 'Why is returning the address of a local non-static array from a C function undefined behavior?',
        options: [
          'Arrays cannot be indexed via pointers in C',
          'The stack frame holding the local array is reclaimed when the function returns',
          'C initializes stack arrays to NULL',
          'Pointers in C can only point to heap structs',
        ],
        correctOptionIndex: 1,
        explanation: 'Automatic storage duration ends upon function exit, leaving the returned pointer dangling.',
        points: 40,
      },
    ],
  },
  {
    id: '10000000-0000-4000-8000-000000000004',
    title: 'C++ STL, RAII & Balanced Brackets',
    category: 'C++',
    topic: 'Stacks, Smart Pointers & Move Semantics',
    difficulty: 'Intermediate',
    durationMinutes: 30,
    assessmentType: 'mixed',
    isPracticeSimulation: false,
    questions: [
      {
        id: '20000000-0000-4000-8000-000000000007',
        questionType: 'coding',
        topic: 'Stack Validation',
        difficulty: 'Beginner',
        prompt: 'Given a string of (), [], and {} characters, print VALID if brackets close in matching order, else INVALID.',
        inputFormat: 'Single line string s.',
        outputFormat: 'VALID or INVALID',
        constraintsText: '1 <= len(s) <= 20000',
        examples: [{ input: '({[]})', output: 'VALID', explanation: 'All brackets match cleanly.' }],
        starterCode: {
          cpp: "#include <iostream>\n#include <stack>\n#include <string>\nusing namespace std;\nint main() {\n    string s; if (!(cin >> s)) return 0;\n    // TODO: validate with std::stack<char>\n    cout << \"INVALID\" << endl;\n    return 0;\n}\n",
          python: "import sys\ns = sys.stdin.read().strip()\n# TODO: validate brackets\nprint('INVALID')\n",
        },
        sampleTestCases: [
          { stdin: '({[]})\n', expectedOutput: 'VALID' },
          { stdin: '([)]\n', expectedOutput: 'INVALID' },
        ],
        hiddenTestCases: [
          { stdin: '((({{{}}})))\n', expectedOutput: 'VALID' },
          { stdin: ']\n', expectedOutput: 'INVALID' },
        ],
        explanation: 'Push opening delimiters onto a stack and verify every closing delimiter matches the top element.',
        points: 60,
      },
      {
        id: '20000000-0000-4000-8000-000000000008',
        questionType: 'mcq',
        topic: 'Smart Pointers',
        difficulty: 'Advanced',
        prompt: 'Which smart pointer pair breaks cyclic reference ownership in a C++ doubly linked graph?',
        options: [
          'Two std::unique_ptr members',
          'std::shared_ptr for ownership and std::weak_ptr for back-references',
          'Raw pointers paired with malloc',
          'std::auto_ptr and void*',
        ],
        correctOptionIndex: 1,
        explanation: 'std::weak_ptr observes a std::shared_ptr without incrementing the strong reference count.',
        points: 40,
      },
    ],
  },
  {
    id: '10000000-0000-4000-8000-000000000005',
    title: 'JavaScript Event Loop, Async & Deduplication',
    category: 'JavaScript',
    topic: 'Closures, Microtasks & Array Transforms',
    difficulty: 'Intermediate',
    durationMinutes: 25,
    assessmentType: 'mixed',
    isPracticeSimulation: false,
    questions: [
      {
        id: '20000000-0000-4000-8000-000000000009',
        questionType: 'coding',
        topic: 'Order-Preserving Deduplication',
        difficulty: 'Beginner',
        prompt: 'Given n integers, print unique integers preserving their first-seen order.',
        inputFormat: 'Line 1: n. Line 2: n integers.',
        outputFormat: 'Space-separated unique integers in first-appearance order.',
        constraintsText: '1 <= n <= 10000',
        examples: [{ input: '6\n4 2 4 1 2 9', output: '4 2 1 9', explanation: 'First occurrences kept.' }],
        starterCode: {
          javascript: "const fs = require('fs');\nconst nums = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nif (nums.length >= 1) {\n  const n = nums[0];\n  const arr = nums.slice(1, 1 + n);\n  // TODO: deduplicate preserving order\n  console.log('');\n}\n",
          python: "import sys\ndata = list(map(int, sys.stdin.read().split()))\nif data:\n    n = data[0]\n    # TODO: preserve insertion order\n",
        },
        sampleTestCases: [{ stdin: '6\n4 2 4 1 2 9\n', expectedOutput: '4 2 1 9' }],
        hiddenTestCases: [{ stdin: '4\n5 5 5 5\n', expectedOutput: '5' }],
        explanation: 'JavaScript Set preserves insertion order cleanly in O(n) average time.',
        points: 60,
      },
      {
        id: '20000000-0000-4000-8000-000000000010',
        questionType: 'mcq',
        topic: 'Microtask Queue',
        difficulty: 'Intermediate',
        prompt: 'In Node.js / browser JS, in what order do `console.log("A")`, `setTimeout(..., 0)` logging `"B"`, and `Promise.resolve().then(...)` logging `"C"` execute?',
        options: ['A, B, C', 'A, C, B', 'C, A, B', 'B, C, A'],
        correctOptionIndex: 1,
        explanation: 'Synchronous code runs first (A), then Promise microtasks drain (C), before macrotask timers (B).',
        points: 40,
      },
    ],
  },
  {
    id: '10000000-0000-4000-8000-000000000006',
    title: 'SQL Indexing, ACID & Window Functions',
    category: 'SQL and DBMS',
    topic: 'PostgreSQL Query Tuning & Transactions',
    difficulty: 'Intermediate',
    durationMinutes: 20,
    assessmentType: 'mcq',
    isPracticeSimulation: false,
    questions: [
      {
        id: '20000000-0000-4000-8000-000000000011',
        questionType: 'mcq',
        topic: 'Composite B-Tree Indexes',
        difficulty: 'Intermediate',
        prompt: 'Which query benefits most from `CREATE INDEX idx_apps_user_stage ON job_applications(user_id, stage)`?',
        options: [
          "WHERE stage = 'Offer'",
          "WHERE user_id = $1 AND stage = 'Interview'",
          'ORDER BY created_at DESC',
          "WHERE notes ILIKE '%remote%'",
        ],
        correctOptionIndex: 1,
        explanation: 'Leftmost prefix equality on user_id followed by stage matches the composite B-Tree index key order.',
        points: 50,
      },
      {
        id: '20000000-0000-4000-8000-000000000012',
        questionType: 'mcq',
        topic: 'Window Functions',
        difficulty: 'Advanced',
        prompt: 'Which window function assigns identical ranks to tied scores WITHOUT leaving gaps in subsequent rank numbers?',
        options: ['ROW_NUMBER()', 'RANK()', 'DENSE_RANK()', 'NTILE(4)'],
        correctOptionIndex: 2,
        explanation: 'DENSE_RANK() increments consecutively (1, 2, 2, 3) when ties occur, unlike RANK() (1, 2, 2, 4).',
        points: 50,
      },
    ],
  },
  {
    id: '10000000-0000-4000-8000-000000000007',
    title: 'Object-Oriented Design & SOLID Principles',
    category: 'Object-Oriented Programming',
    topic: 'Abstraction, SOLID & Composition',
    difficulty: 'Beginner',
    durationMinutes: 15,
    assessmentType: 'mcq',
    isPracticeSimulation: false,
    questions: [
      {
        id: '20000000-0000-4000-8000-000000000013',
        questionType: 'mcq',
        topic: 'Liskov Substitution Principle',
        difficulty: 'Intermediate',
        prompt: 'Which design directly violates the Liskov Substitution Principle (LSP)?',
        options: [
          'Injecting a PaymentGateway interface into an OrderService',
          'A ReadOnlyCollection subclass throwing UnsupportedOperationException on inherited add()',
          'Using composition over inheritance for caching behavior',
          'Returning a narrower covariant subtype from an overridden method',
        ],
        correctOptionIndex: 1,
        explanation: 'Callers expecting a mutable Collection break when substituting a ReadOnlyCollection subclass.',
        points: 50,
      },
      {
        id: '20000000-0000-4000-8000-000000000014',
        questionType: 'mcq',
        topic: 'Dependency Inversion',
        difficulty: 'Beginner',
        prompt: 'What is the core objective of Dependency Inversion Principle?',
        options: [
          'Avoid interfaces in domain services',
          'High-level modules should depend on abstractions rather than concrete low-level implementations',
          'Put all database queries inside UI components',
          'Replace constructors with global singletons',
        ],
        correctOptionIndex: 1,
        explanation: 'Depending on interfaces decouples business logic from concrete storage or transport adapters.',
        points: 50,
      },
    ],
  },
  {
    id: '10000000-0000-4000-8000-000000000008',
    title: 'Operating Systems: Scheduling, Locks & Memory',
    category: 'Operating Systems',
    topic: 'Deadlocks, Virtual Memory & Threads',
    difficulty: 'Intermediate',
    durationMinutes: 20,
    assessmentType: 'mcq',
    isPracticeSimulation: false,
    questions: [
      {
        id: '20000000-0000-4000-8000-000000000015',
        questionType: 'mcq',
        topic: 'Deadlock Prevention',
        difficulty: 'Intermediate',
        prompt: 'Ordering all resource locks globally (always acquire Lock A before Lock B) prevents deadlocks by breaking which Coffman condition?',
        options: ['Mutual Exclusion', 'Hold and Wait', 'No Preemption', 'Circular Wait'],
        correctOptionIndex: 3,
        explanation: 'A strict total lock acquisition order makes a circular dependency cycle impossible.',
        points: 50,
      },
      {
        id: '20000000-0000-4000-8000-000000000016',
        questionType: 'mcq',
        topic: 'Virtual Memory',
        difficulty: 'Advanced',
        prompt: 'What causes Belady’s Anomaly in page replacement?',
        options: [
          'LRU replacement with larger TLB caches',
          'FIFO replacement experiencing more page faults when allocated more physical frames',
          'Write-back dirty page flushing',
          'Thrashing from zero-copy I/O',
        ],
        correctOptionIndex: 1,
        explanation: 'FIFO lacks the stack property, so certain reference strings incur more faults with more frames.',
        points: 50,
      },
    ],
  },
  {
    id: '10000000-0000-4000-8000-000000000009',
    title: 'Computer Networks: HTTP, TCP & TLS',
    category: 'Computer Networks',
    topic: 'Transport Reliability & Web Protocols',
    difficulty: 'Intermediate',
    durationMinutes: 20,
    assessmentType: 'mcq',
    isPracticeSimulation: false,
    questions: [
      {
        id: '20000000-0000-4000-8000-000000000017',
        questionType: 'mcq',
        topic: 'HTTP/2 vs HTTP/3',
        difficulty: 'Advanced',
        prompt: 'Why does HTTP/3 (QUIC) eliminate transport-layer head-of-line blocking compared to HTTP/2 over TCP?',
        options: [
          'QUIC removes TLS encryption entirely',
          'QUIC multiplexes independent streams over UDP so packet loss only stalls the affected stream',
          'QUIC runs inside the browser DOM',
          'QUIC disables congestion control',
        ],
        correctOptionIndex: 1,
        explanation: 'In TCP, one lost packet stalls all HTTP/2 streams on the connection; QUIC isolates loss per stream.',
        points: 50,
      },
      {
        id: '20000000-0000-4000-8000-000000000018',
        questionType: 'mcq',
        topic: 'DNS & Routing',
        difficulty: 'Beginner',
        prompt: 'Which DNS record maps an alias hostname (e.g., www.example.com) to another canonical domain name?',
        options: ['A record', 'MX record', 'CNAME record', 'PTR record'],
        correctOptionIndex: 2,
        explanation: 'CNAME specifies an alias pointing to a canonical hostname.',
        points: 50,
      },
    ],
  },
  {
    id: '10000000-0000-4000-8000-000000000010',
    title: 'Quantitative Aptitude Sprint',
    category: 'Aptitude',
    topic: 'Probability, Ratios & Work Rate',
    difficulty: 'Beginner',
    durationMinutes: 15,
    assessmentType: 'mcq',
    isPracticeSimulation: false,
    questions: [
      {
        id: '20000000-0000-4000-8000-000000000019',
        questionType: 'mcq',
        topic: 'Work & Efficiency',
        difficulty: 'Beginner',
        prompt: 'Service A processes a batch in 6 hours and Service B processes it in 4 hours. Working together, how long do they take?',
        options: ['2.0 hours', '2.4 hours', '3.0 hours', '5.0 hours'],
        correctOptionIndex: 1,
        explanation: 'Combined rate = 1/6 + 1/4 = 5/12 batch/hr -> 12/5 = 2.4 hours.',
        points: 50,
      },
      {
        id: '20000000-0000-4000-8000-000000000020',
        questionType: 'mcq',
        topic: 'Probability',
        difficulty: 'Intermediate',
        prompt: 'Two fair six-sided dice are rolled. What is the probability that their sum is at least 10?',
        options: ['1/6', '1/12', '5/36', '7/36'],
        correctOptionIndex: 0,
        explanation: 'Sums >= 10 are (4,6),(5,5),(6,4),(5,6),(6,5),(6,6) -> 6/36 = 1/6.',
        points: 50,
      },
    ],
  },
  {
    id: '10000000-0000-4000-8000-000000000011',
    title: 'Logical Reasoning & Constraint Deduction',
    category: 'Logical reasoning',
    topic: 'Scheduling & Syllogisms',
    difficulty: 'Intermediate',
    durationMinutes: 15,
    assessmentType: 'mcq',
    isPracticeSimulation: false,
    questions: [
      {
        id: '20000000-0000-4000-8000-000000000021',
        questionType: 'mcq',
        topic: 'Constraint Ordering',
        difficulty: 'Intermediate',
        prompt: 'Four tasks P, Q, R, S run sequentially. P runs before Q; R runs immediately after S; Q is not last. Which task MUST run last?',
        options: ['P', 'Q', 'R', 'S'],
        correctOptionIndex: 2,
        explanation: 'Since R immediately follows S and P precedes Q while Q is not last, only S->R at positions 3->4 satisfies P, Q, S, R.',
        points: 50,
      },
      {
        id: '20000000-0000-4000-8000-000000000022',
        questionType: 'mcq',
        topic: 'Conditional Logic',
        difficulty: 'Beginner',
        prompt: 'Statement: "If the cache hits, latency stays under 5ms." Which statement is logically equivalent (contrapositive)?',
        options: [
          'If latency is under 5ms, the cache hit',
          'If the cache misses, latency exceeds 5ms',
          'If latency is 5ms or more, the cache did not hit',
          'Cache hits always guarantee zero DB load',
        ],
        correctOptionIndex: 2,
        explanation: 'The contrapositive of (P -> Q) is (not Q -> not P).',
        points: 50,
      },
    ],
  },
  {
    id: '10000000-0000-4000-8000-000000000012',
    title: 'Debugging Lab: Binary Search & Off-By-One Bugs',
    category: 'Debugging',
    topic: 'Boundary Conditions & Loop Invariants',
    difficulty: 'Advanced',
    durationMinutes: 30,
    assessmentType: 'debugging',
    isPracticeSimulation: true,
    simulationLabel: 'Independent Practice Simulation — Authored by PlaceX; not an official company hiring test',
    questions: [
      {
        id: '20000000-0000-4000-8000-000000000023',
        questionType: 'debugging',
        topic: 'Lower-Bound Binary Search Bug',
        difficulty: 'Advanced',
        prompt:
          'The starter code below attempts to find the FIRST index of target in a sorted array (or -1 if missing), but fails on duplicate elements and single-element arrays. Fix the bug.',
        inputFormat: 'Line 1: n and target. Line 2: n sorted integers.',
        outputFormat: '0-based index of first occurrence or -1.',
        constraintsText: '1 <= n <= 10000',
        examples: [
          { input: '5 4\n1 4 4 4 9', output: '1', explanation: 'First 4 sits at index 1.' },
          { input: '1 7\n7', output: '0', explanation: 'Single element matches at index 0.' },
        ],
        starterCode: {
          python: "import sys\n\ndef first_index(arr, target):\n    lo, hi = 0, len(arr) - 1\n    ans = -1\n    # BUG: loop condition skips lo == hi and returns mid immediately on match\n    while lo < hi:\n        mid = (lo + hi) // 2\n        if arr[mid] == target:\n            return mid\n        elif arr[mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return ans\n\ndata = list(map(int, sys.stdin.read().split()))\nif data:\n    n, t = data[0], data[1]\n    print(first_index(data[2:2+n], t))\n",
          javascript: "const fs = require('fs');\nfunction firstIndex(arr, target) {\n  let lo = 0, hi = arr.length - 1, ans = -1;\n  // BUG: skips single-element check and stops before finding leftmost match\n  while (lo < hi) {\n    const mid = (lo + hi) >> 1;\n    if (arr[mid] === target) return mid;\n    else if (arr[mid] < target) lo = mid + 1;\n    else hi = mid - 1;\n  }\n  return ans;\n}\nconst tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nif (tokens.length >= 2) {\n  const [n, t, ...rest] = tokens;\n  console.log(firstIndex(rest.slice(0, n), t));\n}\n",
          cpp: "#include <iostream>\n#include <vector>\nusing namespace std;\nint firstIndex(const vector<int>& arr, int target) {\n    int lo = 0, hi = (int)arr.size() - 1, ans = -1;\n    while (lo < hi) {\n        int mid = lo + (hi - lo) / 2;\n        if (arr[mid] == target) return mid;\n        else if (arr[mid] < target) lo = mid + 1;\n        else hi = mid - 1;\n    }\n    return ans;\n}\nint main() {\n    int n, t; if (!(cin >> n >> t)) return 0;\n    vector<int> a(n); for (int i = 0; i < n; ++i) cin >> a[i];\n    cout << firstIndex(a, t) << endl;\n}\n",
        },
        sampleTestCases: [
          { stdin: '5 4\n1 4 4 4 9\n', expectedOutput: '1' },
          { stdin: '1 7\n7\n', expectedOutput: '0' },
        ],
        hiddenTestCases: [
          { stdin: '6 2\n2 2 2 2 2 2\n', expectedOutput: '0' },
          { stdin: '3 10\n1 2 3\n', expectedOutput: '-1' },
        ],
        explanation: 'Use `while (lo <= hi)` and on `arr[mid] == target`, save `ans = mid` and keep searching left via `hi = mid - 1`.',
        points: 100,
      },
    ],
  },
];

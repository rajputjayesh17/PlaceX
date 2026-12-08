import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const MIGRATIONS_DIR = path.resolve(process.cwd(), 'supabase/migrations');

const REQUIRED_TABLES = [
  'profiles',
  'skills',
  'skill_evidence',
  'platform_connections',
  'certificates',
  'projects',
  'internships',
  'activity_sessions',
  'companies',
  'job_roles',
  'salary_records',
  'assessments',
  'questions',
  'submissions',
  'assessment_results',
  'learning_resources',
  'learning_plans',
  'learning_tasks',
  'resumes',
  'job_applications',
  'notifications',
  'audit_logs',
];

describe('Supabase SQL Migrations Verification', () => {
  const schemaSql = fs.readFileSync(path.join(MIGRATIONS_DIR, '001_initial_schema.sql'), 'utf8');
  const rlsSql = fs.readFileSync(path.join(MIGRATIONS_DIR, '002_rls_and_storage.sql'), 'utf8');

  it('defines all 22 required PostgreSQL tables in 001_initial_schema.sql', () => {
    for (const table of REQUIRED_TABLES) {
      const pattern = new RegExp(`CREATE TABLE IF NOT EXISTS public\\.${table}\\b`, 'i');
      expect(schemaSql, `Missing table ${table}`).toMatch(pattern);
    }
  });

  it('enables Row Level Security on all 22 tables in 002_rls_and_storage.sql', () => {
    for (const table of REQUIRED_TABLES) {
      const pattern = new RegExp(`ALTER TABLE public\\.${table} ENABLE ROW LEVEL SECURITY`, 'i');
      expect(rlsSql, `Missing RLS enablement for ${table}`).toMatch(pattern);
    }
  });

  it('protects question answer keys and configures private Storage buckets', () => {
    expect(rlsSql).toContain('CREATE OR REPLACE VIEW public.questions_public AS');
    const viewMatch = rlsSql.match(/CREATE OR REPLACE VIEW public\.questions_public AS[\s\S]*?;/);
    expect(viewMatch?.[0]).toBeTruthy();
    expect(viewMatch?.[0]).not.toContain('correct_option_index');
    expect(rlsSql).toContain("('resumes', 'resumes', false, 5242880");
    expect(rlsSql).toContain('storage_resumes_owner_all');
  });

  it('extends schema in 004 for all 11 platforms, profile fields, and evidence wallet classifications', () => {
    const extSql = fs.readFileSync(path.join(MIGRATIONS_DIR, '004_integrations_and_evidence_wallet.sql'), 'utf8');
    expect(extSql).toContain('target_companies');
    expect(extSql).toContain('technical_skills');
    for (const p of [
      'leetcode',
      'geeksforgeeks',
      'codeforces',
      'github',
      'gitlab',
      'coursera',
      'udemy',
      'nptel',
      'exusskills',
      'linkedin',
      'internshala',
    ]) {
      expect(extSql).toContain(`'${p}'`);
    }
    expect(extSql).toContain("'verified', 'unverified', 'manually_submitted', 'imported'");
  });

  it('adds active learning tracker columns and daily goal in 005_active_learning_tracker.sql', () => {
    const ltSql = fs.readFileSync(path.join(MIGRATIONS_DIR, '005_active_learning_tracker.sql'), 'utf8');
    expect(ltSql).toContain('daily_learning_goal_minutes');
    expect(ltSql).toContain("'manual', 'extension'");
    expect(ltSql).toContain('idx_activity_sessions_user_client_id');
  });

  it('extends schema in 006 and seeds 12 categories in 007 for internal assessments', () => {
    const assessSql = fs.readFileSync(path.join(MIGRATIONS_DIR, '006_internal_assessments_and_coding.sql'), 'utf8');
    const seedSql = fs.readFileSync(path.join(MIGRATIONS_DIR, '007_seed_assessments.sql'), 'utf8');
    expect(assessSql).toContain('hidden_test_cases_json');
    expect(assessSql).toContain("'judge0_isolated', 'demo_mode'");
    const viewMatch = assessSql.match(/CREATE VIEW public\.questions_public AS[\s\S]*?;/);
    expect(viewMatch?.[0]).not.toContain('hidden_test_cases_json');
    expect(seedSql).toContain('Data Structures and Algorithms');
    expect(seedSql).toContain('Debugging');
    expect(seedSql).toContain('not an official company hiring test');
  });

  it('extends companies and salary_records in 008 for category metadata and salary provenance', () => {
    const cmpSql = fs.readFileSync(
      path.join(MIGRATIONS_DIR, '008_company_explorer_and_salary_intelligence.sql'),
      'utf8'
    );
    expect(cmpSql).toContain("'Premium Product Companies'");
    expect(cmpSql).toContain("'IT Services Companies'");
    expect(cmpSql).toContain('fresher_eligibility_json');
    expect(cmpSql).toContain('compensation_type');
    expect(cmpSql).toContain('verification_status');
  });

  it('extends learning plans, tasks, resumes and adds ai_interaction_logs in 009', () => {
    const aiSql = fs.readFileSync(
      path.join(MIGRATIONS_DIR, '009_ai_assistant_and_adaptive_roadmap.sql'),
      'utf8'
    );
    expect(aiSql).toContain('placement_deadline');
    expect(aiSql).toContain('rescheduled_count');
    expect(aiSql).toContain('CREATE TABLE IF NOT EXISTS public.ai_interaction_logs');
    expect(aiSql).toContain('ENABLE ROW LEVEL SECURITY');
  });
});

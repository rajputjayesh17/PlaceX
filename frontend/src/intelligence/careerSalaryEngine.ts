import { CompanyCategory, CompanyItem, SalaryBenchmark } from '../types';
import {
  ConfidenceLevel,
  SkillAnalysisRecord,
  SkillIntelligenceReport,
} from './skillIntelligenceEngine';

export const ALL_COMPANY_CATEGORIES: CompanyCategory[] = [
  'Premium Product Companies',
  'Product-Based Companies',
  'Mid-Sized Technology Companies',
  'IT Services Companies',
  'Consulting Companies',
  'Startups',
];

export interface CompanyRoleMatchResult {
  company: CompanyItem;
  targetRoleMatched: string;
  matchScore: number;
  skillGapPct: number;
  assessmentReadinessPct: number;
  cgpaEligible: boolean | null;
  matchConfidence: ConfidenceLevel;
  confidenceReason: string;
  matchingSkills: Array<{
    skillName: string;
    proficiency: number | null;
    target: number;
    classification: SkillAnalysisRecord['classification'];
  }>;
  missingSkills: Array<{
    skillName: string;
    current: number | null;
    target: number;
    reason: string;
  }>;
  recommendedPreparation: string[];
}

export interface CompensationFactorSnapshot {
  dsaScore: number | null;
  devScore: number | null;
  verifiedProjectsCount: number;
  totalProjectsCount: number;
  verifiedInternshipsCount: number;
  totalInternshipsCount: number;
  verifiedCertificatesCount: number;
  totalCertificatesCount: number;
  assessmentScore: number | null;
  assessmentAttemptsCount: number;
  interviewReadinessPct: number;
  consistencyScore: number;
}

export interface SalaryRangeEstimate {
  ctcMinLpa: number;
  ctcMaxLpa: number;
  fixedBaseMinLpa: number;
  fixedBaseMaxLpa: number;
  variableBonusAvgLpa: number;
  estimatedMonthlyFixedGrossInr: number;
}

export interface SalaryEstimatorReport {
  targetRole: string;
  targetCity: string;
  experienceBand: 'Campus Fresher' | '0-1 Years' | '1-3 Years';
  currentRealistic: SalaryRangeEstimate;
  stretchTarget: SalaryRangeEstimate;
  longTermTarget: SalaryRangeEstimate;
  confidenceLevel: ConfidenceLevel;
  confidenceReason: string;
  matchedRecordsCount: number;
  verifiedRecordsCount: number;
  supportingEvidence: Array<{
    factor: string;
    valueLabel: string;
    verificationNote: string;
  }>;
  missingSkills: string[];
  assumptions: string[];
  disclaimer: string;
  eligibleCategories: CompanyCategory[];
}

function findSkillMatch(skillReport: SkillIntelligenceReport, requiredName: string): SkillAnalysisRecord | undefined {
  const reqLow = requiredName.toLowerCase();
  return skillReport.skills.find((s) => {
    const skLow = s.skillName.toLowerCase();
    return (
      skLow === reqLow ||
      skLow.includes(reqLow) ||
      reqLow.includes(skLow) ||
      reqLow.split(/[&,/]+/).some((part) => part.trim().length >= 3 && skLow.includes(part.trim()))
    );
  });
}

export function evaluateCompanyRoleMatch(params: {
  company: CompanyItem;
  skillReport: SkillIntelligenceReport;
  studentCgpa?: number | null;
  completedAssessmentCategories?: Set<string>;
  preferredRole?: string;
}): CompanyRoleMatchResult {
  const { company, skillReport, studentCgpa, completedAssessmentCategories, preferredRole } = params;
  const reqSkills = company.requiredSkills;

  const matchingSkills: CompanyRoleMatchResult['matchingSkills'] = [];
  const missingSkills: CompanyRoleMatchResult['missingSkills'] = [];

  let totalScoreSum = 0;
  let totalTargetSum = 0;
  let verifiedCount = 0;
  let estimatedCount = 0;

  for (const reqName of reqSkills) {
    const matched = findSkillMatch(skillReport, reqName);
    const target = matched?.targetProficiency ?? 75;
    totalTargetSum += target;

    if (!matched || matched.estimatedProficiency === null) {
      missingSkills.push({
        skillName: matched?.skillName ?? reqName,
        current: null,
        target,
        reason: matched?.confidenceReason || 'No objective assessment or project evidence found.',
      });
    } else {
      const prof = matched.estimatedProficiency;
      if (matched.classification === 'verified') verifiedCount += 1;
      else if (matched.classification === 'estimated') estimatedCount += 1;

      const effectiveRatio = Math.min(1, prof / Math.max(1, target));
      totalScoreSum += effectiveRatio * target;

      if (prof >= target - 8) {
        matchingSkills.push({
          skillName: matched.skillName,
          proficiency: prof,
          target,
          classification: matched.classification,
        });
      } else {
        missingSkills.push({
          skillName: matched.skillName,
          current: prof,
          target,
          reason: `${prof}% vs ${target}% bar (${target - prof} pts gap${matched.classification === 'estimated' ? ', estimated only' : ''}).`,
        });
      }
    }
  }

  const rawSkillFit = totalTargetSum > 0 ? Math.round((totalScoreSum / totalTargetSum) * 100) : 0;
  const skillGapPct = Math.max(0, 100 - rawSkillFit);

  const oaTopics = company.assessmentTopics ?? [];
  let coveredOa = 0;
  if (completedAssessmentCategories) {
    for (const topic of oaTopics) {
      if (completedAssessmentCategories.has(topic)) {
        coveredOa += 1;
      } else {
        const topicSkill = findSkillMatch(skillReport, topic);
        if (topicSkill && topicSkill.assessmentAttemptsCount > 0) coveredOa += 1;
      }
    }
  }
  const assessmentReadinessPct =
    oaTopics.length > 0 ? Math.round(((coveredOa / oaTopics.length) * 0.5 + (rawSkillFit / 100) * 0.5) * 100) : rawSkillFit;

  const verifiedRatio = reqSkills.length > 0 ? verifiedCount / reqSkills.length : 0;
  const evidencedRatio = reqSkills.length > 0 ? (verifiedCount + estimatedCount) / reqSkills.length : 0;

  let matchConfidence: ConfidenceLevel = 'Insufficient';
  let confidenceReason = 'No evaluated skills match this company yet.';
  if (evidencedRatio === 0) {
    matchConfidence = 'Insufficient';
    confidenceReason = 'Zero required company skills have verified or estimated evidence.';
  } else if (verifiedRatio >= 0.5) {
    matchConfidence = 'High';
    confidenceReason = `${verifiedCount}/${reqSkills.length} core skills backed by verified assessments or analyzed code/projects.`;
  } else if (verifiedCount >= 1 || evidencedRatio >= 0.5) {
    matchConfidence = 'Moderate';
    confidenceReason = `${verifiedCount} verified and ${estimatedCount} estimated matches; verify remaining missing skills.`;
  } else {
    matchConfidence = 'Low';
    confidenceReason = 'Matches rely primarily on unverified estimates without internal assessment proof.';
  }

  const cgpaEligible =
    typeof studentCgpa === 'number' && studentCgpa > 0
      ? studentCgpa >= (company.fresherEligibility?.minCgpa ?? 0)
      : null;

  const targetRoleMatched =
    (preferredRole && company.roles.includes(preferredRole) ? preferredRole : company.roles[0]) ?? 'Software Engineer';

  const recommendedPreparation: string[] = [];
  for (const ms of missingSkills.slice(0, 3)) {
    recommendedPreparation.push(
      ms.current === null
        ? `Validate "${ms.skillName}" via an internal assessment or analyzed repository.`
        : `Close the ${ms.target - ms.current}-point gap in "${ms.skillName}".`
    );
  }
  if (oaTopics.length > 0) {
    recommendedPreparation.push(`Practice timed tests in: ${oaTopics.slice(0, 3).join(', ')}.`);
  }

  return {
    company,
    targetRoleMatched,
    matchScore: rawSkillFit,
    skillGapPct,
    assessmentReadinessPct,
    cgpaEligible,
    matchConfidence,
    confidenceReason,
    matchingSkills,
    missingSkills,
    recommendedPreparation,
  };
}

export function extractCompensationFactors(params: {
  skillReport: SkillIntelligenceReport;
  projectsCount: number;
  verifiedProjectsCount: number;
  internshipsCount: number;
  verifiedInternshipsCount: number;
  certificatesCount: number;
  verifiedCertificatesCount: number;
  overallReadinessScore: number;
}): CompensationFactorSnapshot {
  const { skillReport } = params;
  const dsaIds = ['dsa-arrays-hashing', 'dsa-trees-graphs', 'dsa-dp'];
  const devIds = ['frontend-react', 'backend-apis', 'lang-javascript-ts', 'lang-python', 'sql-dbms', 'distributed-caching'];

  const dsaScores = skillReport.skills
    .filter((s) => dsaIds.includes(s.skillId) && s.estimatedProficiency !== null)
    .map((s) => s.estimatedProficiency!);
  const devScores = skillReport.skills
    .filter((s) => devIds.includes(s.skillId) && s.estimatedProficiency !== null)
    .map((s) => s.estimatedProficiency!);

  const dsaScore = dsaScores.length ? Math.round(dsaScores.reduce((a, b) => a + b, 0) / dsaScores.length) : null;
  const devScore = devScores.length ? Math.round(devScores.reduce((a, b) => a + b, 0) / devScores.length) : null;

  const attempts = skillReport.topicAccuracy;
  const totalAttempts = attempts.reduce((a, t) => a + t.attempts, 0);
  const assessmentScore =
    attempts.length > 0 ? Math.round(attempts.reduce((a, t) => a + t.avgScorePct, 0) / attempts.length) : null;

  return {
    dsaScore,
    devScore,
    verifiedProjectsCount: params.verifiedProjectsCount,
    totalProjectsCount: params.projectsCount,
    verifiedInternshipsCount: params.verifiedInternshipsCount,
    totalInternshipsCount: params.internshipsCount,
    verifiedCertificatesCount: params.verifiedCertificatesCount,
    totalCertificatesCount: params.certificatesCount,
    assessmentScore,
    assessmentAttemptsCount: totalAttempts,
    interviewReadinessPct: params.overallReadinessScore,
    consistencyScore: skillReport.consistency.consistencyScore,
  };
}

export function estimateCompensationBands(params: {
  factors: CompensationFactorSnapshot;
  missingSkills: string[];
  targetRole: string;
  targetCity?: string;
  experienceBand?: 'Campus Fresher' | '0-1 Years' | '1-3 Years';
  availableSalaryRecords: SalaryBenchmark[];
  simulationOverrides?: {
    dsaScore?: number;
    devScore?: number;
    assessmentReadinessPct?: number;
    verifiedProjectsCount?: number;
    internshipsCount?: number;
    targetCity?: string;
    targetRole?: string;
  };
}): SalaryEstimatorReport {
  const role = params.simulationOverrides?.targetRole || params.targetRole || 'Full-Stack Engineer';
  const city = params.simulationOverrides?.targetCity || params.targetCity || 'Bengaluru';
  const experienceBand = params.experienceBand || 'Campus Fresher';

  const dsa = params.simulationOverrides?.dsaScore ?? params.factors.dsaScore ?? 35;
  const dev = params.simulationOverrides?.devScore ?? params.factors.devScore ?? 35;
  const readiness = params.simulationOverrides?.assessmentReadinessPct ?? params.factors.interviewReadinessPct;
  const projCount = params.simulationOverrides?.verifiedProjectsCount ?? params.factors.verifiedProjectsCount;
  const internCount = params.simulationOverrides?.internshipsCount ?? params.factors.totalInternshipsCount;
  const assess = params.factors.assessmentScore ?? readiness;
  const certBoost = Math.min(5, params.factors.verifiedCertificatesCount * 2 + params.factors.totalCertificatesCount);

  let cohort = params.availableSalaryRecords.filter(
    (r) =>
      r.year >= 2025 &&
      r.experienceBand === experienceBand &&
      (r.role.toLowerCase() === role.toLowerCase() || role.toLowerCase().includes(r.role.toLowerCase().split(' ')[0]))
  );
  if (cohort.length === 0) {
    cohort = params.availableSalaryRecords.filter((r) => r.year >= 2025 && r.experienceBand === 'Campus Fresher');
  }

  const verifiedRecordsCount = cohort.filter((r) => r.verificationStatus === 'verified').length;
  const cityFiltered = cohort.filter((r) => r.city.toLowerCase() === city.toLowerCase());
  const benchmarkSource = cityFiltered.length > 0 ? cityFiltered : cohort;

  const marketP25 = Number((benchmarkSource.reduce((a, b) => a + b.p25Lpa, 0) / Math.max(1, benchmarkSource.length)).toFixed(1));
  const marketP50 = Number((benchmarkSource.reduce((a, b) => a + b.p50Lpa, 0) / Math.max(1, benchmarkSource.length)).toFixed(1));
  const marketP75 = Number((benchmarkSource.reduce((a, b) => a + b.p75Lpa, 0) / Math.max(1, benchmarkSource.length)).toFixed(1));
  const marketP90 = Number((benchmarkSource.reduce((a, b) => a + b.p90Lpa, 0) / Math.max(1, benchmarkSource.length)).toFixed(1));
  const avgBaseShare =
    benchmarkSource.reduce((a, b) => a + b.baseSharePct, 0) / Math.max(1, benchmarkSource.length) / 100;
  const avgBonusShare =
    benchmarkSource.reduce((a, b) => a + b.bonusSharePct, 0) / Math.max(1, benchmarkSource.length) / 100;

  const projectScore = Math.min(100, 40 + projCount * 22);
  const internScore = Math.min(100, 35 + internCount * 35);
  const compositeReadiness = Math.max(
    15,
    Math.min(
      98,
      Math.round(
        dsa * 0.25 +
          dev * 0.25 +
          assess * 0.18 +
          readiness * 0.14 +
          projectScore * 0.10 +
          internScore * 0.08 +
          certBoost * 0.4
      )
    )
  );

  const curvePosition = Math.max(0.05, Math.min(0.95, (compositeReadiness - 35) / 58));
  const currentMid = marketP25 + (marketP90 - marketP25) * (curvePosition * 0.78);
  const stretchMid = Math.min(marketP90 * 1.05, currentMid + (marketP75 - marketP25) * 0.35 + 2.5);

  const buildBand = (centerLpa: number, spread: number, baseShare: number): SalaryRangeEstimate => {
    const ctcMinLpa = Number(Math.max(3.5, centerLpa - spread).toFixed(1));
    const ctcMaxLpa = Number(Math.max(ctcMinLpa + 1.2, centerLpa + spread).toFixed(1));
    const fixedBaseMinLpa = Number((ctcMinLpa * baseShare).toFixed(1));
    const fixedBaseMaxLpa = Number((ctcMaxLpa * baseShare).toFixed(1));
    const variableBonusAvgLpa = Number((((ctcMinLpa + ctcMaxLpa) / 2) * avgBonusShare).toFixed(1));
    const estimatedMonthlyFixedGrossInr = Math.round(((fixedBaseMinLpa + fixedBaseMaxLpa) / 2) * 100000 / 12);
    return {
      ctcMinLpa,
      ctcMaxLpa,
      fixedBaseMinLpa,
      fixedBaseMaxLpa,
      variableBonusAvgLpa,
      estimatedMonthlyFixedGrossInr,
    };
  };

  const currentRealistic = buildBand(currentMid, 2.0, avgBaseShare);
  const stretchTarget = buildBand(stretchMid, 2.8, Math.max(0.62, avgBaseShare - 0.04));

  const longTermRef = params.availableSalaryRecords.filter(
    (r) => r.experienceBand === '1-3 Years' && (r.role === role || r.role === 'Full-Stack Engineer')
  );
  const ltCurveMid =
    longTermRef.length > 0
      ? (() => {
          const ltP25 = longTermRef.reduce((a, b) => a + b.p25Lpa, 0) / longTermRef.length;
          const ltP90 = longTermRef.reduce((a, b) => a + b.p90Lpa, 0) / longTermRef.length;
          return ltP25 + (ltP90 - ltP25) * Math.min(0.92, curvePosition * 0.85 + 0.1);
        })()
      : marketP50 * 1.55;
  const ltMid = Math.max(stretchMid + 4.5, ltCurveMid);
  const longTermTarget = buildBand(ltMid, 3.8, 0.72);

  const hasObjectiveScores =
    params.factors.dsaScore !== null ||
    params.factors.devScore !== null ||
    params.factors.assessmentAttemptsCount > 0;
  let confidenceLevel: ConfidenceLevel = 'Insufficient';
  let confidenceReason = 'No verified assessments or objective skill evidence found; band defaults to wide baseline.';
  if (params.simulationOverrides) {
    confidenceLevel = 'Low';
    confidenceReason = 'Hypothetical Simulator scenario — reflects "what-if" adjustments rather than verified proof.';
  } else if (hasObjectiveScores && verifiedRecordsCount >= 2 && params.factors.assessmentAttemptsCount >= 3) {
    confidenceLevel = 'High';
    confidenceReason = `Supported by verified student evidence (${params.factors.assessmentAttemptsCount} graded runs) and ${verifiedRecordsCount} verified salary records.`;
  } else if (hasObjectiveScores) {
    confidenceLevel = 'Moderate';
    confidenceReason = `Grounded in student evidence (${params.factors.assessmentAttemptsCount} assessments/runs), using sample/illustrative market bands (${verifiedRecordsCount} verified DB records).`;
  }

  const eligibleCategories: CompanyCategory[] = ['IT Services Companies', 'Consulting Companies'];
  if (compositeReadiness >= 55) eligibleCategories.push('Mid-Sized Technology Companies');
  if (compositeReadiness >= 68) eligibleCategories.push('Product-Based Companies', 'Startups');
  if (compositeReadiness >= 82) eligibleCategories.push('Premium Product Companies');

  return {
    targetRole: role,
    targetCity: city,
    experienceBand,
    currentRealistic,
    stretchTarget,
    longTermTarget,
    confidenceLevel,
    confidenceReason,
    matchedRecordsCount: benchmarkSource.length,
    verifiedRecordsCount,
    supportingEvidence: [
      {
        factor: 'DSA Performance',
        valueLabel:
          params.simulationOverrides?.dsaScore !== undefined
            ? `${dsa}% (Simulated)`
            : params.factors.dsaScore !== null
            ? `${params.factors.dsaScore}%`
            : 'Insufficient Evidence',
        verificationNote: params.factors.dsaScore !== null ? 'Verified/estimated DSA skills' : 'Conservative baseline floor used',
      },
      {
        factor: 'Development & Databases',
        valueLabel:
          params.simulationOverrides?.devScore !== undefined
            ? `${dev}% (Simulated)`
            : params.factors.devScore !== null
            ? `${params.factors.devScore}%`
            : 'Insufficient Evidence',
        verificationNote: 'React, Backend APIs, SQL, JS/TS & Systems',
      },
      {
        factor: 'GitHub & Portfolio Projects',
        valueLabel: `${projCount} verified / ${params.factors.totalProjectsCount} total`,
        verificationNote: 'Repo structure, tests, CI & stack signals',
      },
      {
        factor: 'Internships',
        valueLabel: `${internCount} logged (${params.factors.verifiedInternshipsCount} officer-verified)`,
        verificationNote: 'Applied industry internship proof',
      },
      {
        factor: 'Certificates',
        valueLabel: `${params.factors.totalCertificatesCount} logged (${params.factors.verifiedCertificatesCount} verified)`,
        verificationNote: 'Supporting credential signal',
      },
      {
        factor: 'Internal Assessments & Readiness',
        valueLabel: `${assess}% avg score · ${readiness}/100 readiness`,
        verificationNote: `${params.factors.assessmentAttemptsCount} graded runs recorded`,
      },
    ],
    missingSkills: params.missingSkills.slice(0, 6),
    assumptions: [
      `City market reference calibrated to ${city} (${cityFiltered.length > 0 ? `${cityFiltered.length} matching cohorts` : 'broader tech hub fallback'}).`,
      `Fixed base estimated at ~${Math.round(avgBaseShare * 100)}% of Total CTC; annual CTC is NEVER presented as fixed net in-hand salary.`,
      verifiedRecordsCount === 0
        ? 'Curves currently use PlaceX Sample Reference Illustrations because zero officer-verified live salary records exist in storage.'
        : `Blends ${verifiedRecordsCount} verified database records with reference cohort curves.`,
      'Actual offers vary with interview outcomes, hiring budgets, equity vesting schedules, and negotiation.',
    ],
    disclaimer:
      'Estimates and what-if simulations are informational benchmarks derived from current readiness and reference cohorts. They do not guarantee compensation offers or salary increases.',
    eligibleCategories,
  };
}

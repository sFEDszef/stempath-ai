import type { LearningArtifacts, StageId, STEMTask } from '@/types';
import { meaningfulEvidence, unresolvedDifficulty } from './evidence';

export const WIND_TRIAL_RECORD = 'wind_trial_log';
export const WIND_REVIEW = {en: 'Please review the saved wind car trial log.', zh: '请查看已保存的小车试跑记录。'} as const;
export const WIND_TRIAL_CRITERION = 'WIND_TRIAL_EVIDENCE';
export const WIND_TRIAL_LIMIT = 3;
export const WIND_CAR_GOAL_METRES = 3;

export interface WindTrials {
  conditions: string;
  baseline: number[];
  change: string;
  reason: string;
  revision: number[];
  sameConditions: boolean;
}

export const emptyWindTrials: WindTrials = {
  conditions: '', baseline: [], change: '', reason: '', revision: [], sameConditions: false,
};

export function isWindTrialTask(task: STEMTask) {
  return task.id === 'wind-car';
}

export function isWindTrialStage(stage: StageId): stage is 'test' | 'improve' {
  return stage === 'test' || stage === 'improve';
}

export function readWindTrials(records: LearningArtifacts): WindTrials | undefined {
  const raw = records.test?.[WIND_TRIAL_RECORD];
  if (!raw) return;
  let log: WindTrials;
  try {
    log = JSON.parse(raw);
  } catch {
    return;
  }
  const validRuns = (runs: unknown): runs is number[] =>
    Array.isArray(runs) && runs.length <= WIND_TRIAL_LIMIT
      && runs.every(n => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1000);
  if (!log || !validRuns(log.baseline) || !validRuns(log.revision)
    || typeof log.sameConditions !== 'boolean'
    || ![log.conditions, log.change, log.reason].every(value => typeof value === 'string' && value.length <= 55)) return;
  const {conditions, baseline, change, reason, revision, sameConditions} = log;
  return {conditions, baseline, change, reason, revision, sameConditions};
}

function hasTrialDetail(value: string) {
  return meaningfulEvidence(value) && !unresolvedDifficulty(value) && /\p{L}/u.test(value);
}

export function windTrialCriteria(log: WindTrials, stage: 'test' | 'improve') {
  const evidence: Record<string, boolean> = {
    WIND_BASELINE_RUNS: log.baseline.length >= 2,
    WIND_TEST_CONDITIONS: hasTrialDetail(log.conditions),
  };
  if (stage === 'improve') {
    evidence.WIND_ONE_CHANGE = hasTrialDetail(log.change) && hasTrialDetail(log.reason);
    evidence.WIND_REPEAT_RUNS = log.revision.length >= 2;
    evidence.WIND_SAME_CONDITIONS = log.sameConditions;
  }
  return evidence;
}

export function meanDistance(runs: number[]) {
  return runs.length ? runs.reduce((sum, value) => sum + value, 0) / runs.length : undefined;
}

// A chat measurement is a cue to help the child fill in the log, never a saved run.
function reportedDistance(message: string) {
  const text = message.trim();
  if (/目标|至少|预计|还没|没跑|没测|猜|可能|应该|希望|会跑|[?？]|\b(?:goal|at least|expect|hope|might|will|would|predict|not yet)\b/i.test(text)) return;
  const match = text.match(/(?:^|跑了|走了|测到|测得|量到|量了|第[一二三123]次|\b(?:ran|went|travelled|traveled|measured|got))\s*[:：]?\s*(\d+(?:\.\d+)?)\s*(?:米|m\b|metres?\b|meters?\b)[。.!！\s]*$/i);
  if (match && Number(match[1]) <= 1000) return match[1];
}

export function trialCoachReply(log: WindTrials, stage: 'test' | 'improve' | 'reflect', zh: boolean, ready: boolean, message = '') {
  const readings = zh ? '米' : ' m';
  const baseline = log.baseline.length ? log.baseline.join(' / ') + readings : '';
  const revision = log.revision.length ? log.revision.join(' / ') + readings : '';
  const changed = hasTrialDetail(log.change) ? log.change.trim() : '';
  const summary = [
    baseline && (zh ? `第一版小车测到 ${baseline}。` : `The first car measured ${baseline}.`),
    changed && (zh ? `你改了「${changed}」。` : `You changed “${changed}”.`),
    revision && (zh ? `第二版测到 ${revision}。` : `Version 2 measured ${revision}.`),
  ].filter(Boolean).join(' ');
  if (ready) return summary + (zh ? ' 记录已经够用，可以在提示中选择进入下一阶段。' : ' Your evidence is ready. Use the prompt to move to the next stage.');
  const runs = stage === 'test' ? log.baseline : log.revision;
  const distance = reportedDistance(message);
  if (stage !== 'reflect' && runs.length < 2 && distance && hasTrialDetail(log.conditions)) {
    const run = runs.length + 1;
    return zh
      ? `你说的是 ${distance} 米。聊天里的数字还没填进表格。能把这次小车跑的距离填在上方「第 ${run} 次（米）」里，再点保存吗？`
      : `You mentioned ${distance} m. Chat does not fill in the log. Can you enter the car’s distance in “Run ${run} (m)” above and save it?`;
  }
  let question: string;
  if (stage === 'reflect') {
    question = zh ? '回看两版小车的距离，你会用哪一次试跑解释自己的发现？' : 'Which car run would you point to when explaining what you learned?';
  } else if (!hasTrialDetail(log.conditions)) {
    question = zh ? '为了比较小车每次跑的距离，哪一样条件要保持不变？' : 'What will you keep the same when you compare how far the car travels?';
  } else if (log.baseline.length < 2) {
    question = zh ? '保持刚记下的条件，再跑一次。小车这次走了多少米？' : 'Keep the same setup and run again. How far did the car go this time?';
  } else if (!changed) {
    question = zh ? '看第一版的距离，你会只改小车的哪一个地方？' : 'Looking at version 1, which single part of the car would you change?';
  } else if (!hasTrialDetail(log.reason)) {
    question = zh ? '第一版小车跑的时候，你看到了什么让你想改这里？' : 'What did you notice about the first car that made you want to change this part?';
  } else if (log.revision.length < 2) {
    question = zh ? '用第一版的条件试跑第二版。这次小车实际走了多少米？' : 'Test version 2 using the same setup. How far did the car actually go?';
  } else if (!log.sameConditions) {
    question = zh ? '对照第一版的记录，两版小车的试跑条件一样吗？' : 'Were both versions of the car tested under the same conditions?';
  } else {
    question = zh ? '看着两版距离，你能用其中一个数字说说改动后的变化吗？' : 'Can you use one of the car’s distances to explain what changed?';
  }
  return [summary, question].filter(Boolean).join(' ');
}

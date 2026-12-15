import {describe, expect, it} from 'vitest';
import {demoTasks} from '@/data/tasks';
import {conditionConfig} from '@/lib/research/config';
import {validateSession} from '@/lib/research/integrity';
import {recordEvent, startSession} from '@/lib/research/session';
import {concreteLanguageValid} from '@/lib/stem/concreteCoaching';
import {youngReply} from '@/lib/stem/youngLearner';
import type {ChatRequest} from '@/types';
import {assessLocalReadiness, restoreReadiness} from '@/lib/stem/readiness';
import {shouldPromptReady} from '@/lib/stem/readyPrompt';
import {emptyWindTrials, readWindTrials, trialCoachReply, WIND_TRIAL_RECORD, type WindTrials} from '@/lib/stem/windTrials';

const car = demoTasks[0];
const baseline = {...emptyWindTrials, conditions: '同一风扇、同一起点', baseline: [2.6, 2.9]};
const revision = {...baseline, change: '把帆做大一点', reason: '想看看能否接到更多风', revision: [3.1, 3.2]};
const records = (trial: WindTrials) => ({test: {[WIND_TRIAL_RECORD]: JSON.stringify(trial)}});

describe('wind car trials', () => {
  it('requires two measured trials and preserves zero as a measurement', () => {
    expect(assessLocalReadiness(car, 'test', records({...baseline, baseline: [0]}))).toMatchObject({ready: false, requiredRounds: 0});
    const ready = assessLocalReadiness(car, 'test', records({...baseline, baseline: [0, 2.9]}));
    expect(ready).toMatchObject({ready: true, meaningfulRounds: 0});
    expect(shouldPromptReady('test', 'test', [], undefined, ready)).toBe(true);
    expect(shouldPromptReady('test', 'test', [], undefined, {...ready, criterion: 'TASK_STAGE_RUBRIC'})).toBe(false);
    expect(shouldPromptReady('test', 'test', ['test'], undefined, ready)).toBe(false);
    expect(readWindTrials(records({...baseline, baseline: [-1, 2.9]}))).toBeUndefined();
  });

  it('waits for an explained change and a fair re-test, then restores readiness from saved evidence', () => {
    expect(assessLocalReadiness(car, 'improve', records({...revision, revision: []})).ready).toBe(false);
    expect(assessLocalReadiness(car, 'improve', records(revision)).missingCriteria).toContain('WIND_SAME_CONDITIONS');
    const fair = records({...revision, sameConditions: true});
    expect(restoreReadiness(car, fair, {}, {}).improve).toMatchObject({ready: true, criterion: 'WIND_TRIAL_EVIDENCE'});
    expect(assessLocalReadiness(car, 'improve', fair, [{role: 'student', text: '我还是不懂'}]).ready).toBe(false);
    expect(assessLocalReadiness(demoTasks[1], 'improve', fair)).toMatchObject({ready: false, requiredRounds: 5});
  });

  it('coaches from both versions and the selected change without inventing data', () => {
    const coaching = trialCoachReply(revision, 'improve', true, false);
    for (const detail of ['2.6', '2.9', '3.1', '3.2', revision.change, '条件一样吗']) {
      expect(coaching).toContain(detail);
    }
  });

  it.each(['我还不懂', '我不知道改哪里', 'not sure', '???', '123'])('pauses when trial fields contain %s', value => {
    const complete = {...revision, sameConditions: true};
    expect(assessLocalReadiness(car, 'test', records({...complete, conditions: value})).ready).toBe(false);
    for (const key of ['change', 'reason']) {
      expect(assessLocalReadiness(car, 'improve', records({...complete, [key]: value})).ready).toBe(false);
    }
  });

  it.each([
    {zh: true, stage: 'test' as const, message: '第二次跑了2.8米', field: '第 2 次'},
    {zh: false, stage: 'improve' as const, message: 'The car went 2.8 metres.', field: 'Run 2'},
  ])('helps transfer a measurement from chat to the $stage form without saving it', ({zh, stage, message, field}) => {
    const log = stage === 'test' ? {...baseline, baseline: [2.6]} : {...revision, revision: [3.1]};
    const request: ChatRequest = {task: car, stage, message, level: 2, artifacts: records(log), completed: [], history: []};
    const reply = youngReply(request, zh);
    expect(reply).toContain('2.8');
    expect(reply).toContain(field);
    expect(concreteLanguageValid(reply, request)).toBe(true);
    expect(readWindTrials(request.artifacts)).toEqual(log);
    expect(youngReply({...request, message: zh ? '我猜会跑了2.8米' : 'I predict 2.8 metres.'}, zh)).not.toContain('2.8');
  });

  it('accepts zero-round events only for structured wind-car trials, including translated tasks', () => {
    const makeSession = (task: typeof car) => recordEvent(startSession(task, conditionConfig()), 'STAGE_READY', {
      readinessPolicyVersion: 'task-rubric-v1', taskRevision: 1, meaningfulRounds: 0, requiredRounds: 0,
      ready: true, readinessSource: 'LOCAL_RECORD', reasonCategory: 'WIND_TRIAL_EVIDENCE',
      systemAction: 'SEMANTIC_MINIMUM_EVIDENCE', criteriaRequiredCount: 2, criteriaSatisfiedCount: 2,
    }, Date.now(), 'test');
    expect(validateSession(makeSession({...car, title: '风力小车'})).errors).toEqual([]);
    expect(validateSession(makeSession(demoTasks[1])).status).toBe('FAIL');
  });
});

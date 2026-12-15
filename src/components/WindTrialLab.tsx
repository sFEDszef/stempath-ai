'use client';

import { meanDistance, type WindTrials, WIND_CAR_GOAL_METRES, WIND_TRIAL_LIMIT } from '@/lib/stem/windTrials';

interface Props {
  log: WindTrials;
  stage: 'test' | 'improve' | 'reflect';
  zh: boolean;
  disabled: boolean;
  coachEnabled: boolean;
  onSave: (log: WindTrials) => void;
}

export function WindTrialLab({ log, stage, zh, disabled, coachEnabled, onSave }: Props) {
  const baseline = stage === 'test';
  const editable = stage !== 'reflect' && !disabled;
  const distances = baseline ? log.baseline : log.revision;
  const means = [meanDistance(log.baseline), meanDistance(log.revision)];

  function save(form: HTMLFormElement) {
    const data = new FormData(form);
    const runs = Array.from({ length: WIND_TRIAL_LIMIT }, (_, i) => String(data.get(`run-${i}`) ?? '').trim())
      .filter(Boolean).map(Number);
    onSave(baseline
      ? { ...log, conditions: String(data.get('conditions')).trim(), baseline: runs, sameConditions: false }
      : { ...log, change: String(data.get('change')).trim(), reason: String(data.get('reason')).trim(), revision: runs, sameConditions: data.get('same') === 'on' });
  }

  return (
    <section className="hub-card wind-trial-lab" aria-labelledby="wind-trial-title">
      <h2 id="wind-trial-title">{zh ? '风力小车试跑记录' : 'Wind car trial log'}</h2>
      <p>{zh ? '每版至少试跑两次。记录实际距离，看看一次改动带来了什么变化。' : 'Run each version at least twice. Record the distances to see what changed.'}</p>
      {stage === 'improve' && log.baseline.length < 2 && (
        <p>{zh ? '要对比结果，请先回到「测一测」，补记第一版的两次距离。' : 'To compare results, return to Test and record two distances for version 1.'}</p>
      )}
      {stage !== 'reflect' && (
        <form key={stage} onSubmit={event => { event.preventDefault(); save(event.currentTarget); }}>
          <fieldset disabled={!editable}>
            <legend>{baseline ? (zh ? '第一版 · 先试原来的设计' : 'Version 1 · Test your first design') : (zh ? '第二版 · 只改一个地方' : 'Version 2 · Change one thing')}</legend>
            {baseline ? (
              <label>{zh ? '试跑时保持一样的条件' : 'Conditions you keep the same'}
                <input name="conditions" defaultValue={log.conditions} maxLength={55} required placeholder={zh ? '比如风扇位置、起点线' : 'For example, fan position and starting line'} />
              </label>
            ) : (
              <>
                <p>{zh ? '第一版的试跑条件' : 'Version 1 conditions'} · {log.conditions || '—'}</p>
                <label>{zh ? '你只改了什么？' : 'What one thing did you change?'}
                  <input name="change" defaultValue={log.change} maxLength={55} required />
                </label>
                <label>{zh ? '为什么改这里？' : 'Why did you change it?'}
                  <input name="reason" defaultValue={log.reason} maxLength={55} />
                </label>
              </>
            )}
            <div className="wind-trial-inputs">
              {Array.from({ length: WIND_TRIAL_LIMIT }, (_, i) => (
                <label key={i}>{zh ? `第 ${i + 1} 次（米）` : `Run ${i + 1} (m)`}
                  <input name={`run-${i}`} type="number" inputMode="decimal" min="0" max="1000" step="0.01" required={baseline && i === 0} defaultValue={distances[i]} />
                </label>
              ))}
            </div>
            {!baseline && (
              <label className="wind-trial-checkbox"><input name="same" type="checkbox" defaultChecked={log.sameConditions} />
                {zh ? '两版的试跑条件保持一样' : 'Both versions used the same test conditions'}
              </label>
            )}
            <button className="primary-button" type="submit">
              {coachEnabled ? (zh ? '保存并请教练看' : 'Save and ask the coach') : (zh ? '保存试跑' : 'Save trial runs')}
            </button>
          </fieldset>
        </form>
      )}
      <div className="wind-trial-comparison" aria-live="polite" aria-label={zh ? '两版结果对比' : 'Compare both versions'}>
        {[log.baseline, log.revision].map((runs, index) => (
          <div key={index}>
            <strong>{zh ? `第 ${index + 1} 版` : `Version ${index + 1}`}</strong>
            {index === 1 && log.change && <p>{log.change}</p>}
            <p>{runs.length ? runs.map(value => `${value} m`).join(' · ') : (zh ? '等待试跑' : 'Awaiting trials')}</p>
            {runs.length > 0 && <p>{zh
              ? `${runs.filter(value => value >= WIND_CAR_GOAL_METRES).length} / ${runs.length} 次达到 3 米`
              : `${runs.filter(value => value >= WIND_CAR_GOAL_METRES).length} / ${runs.length} runs reached 3 m`}</p>}
            {means[index] !== undefined && <p>{zh ? '平均' : 'Mean'} · {means[index]!.toFixed(2)} m</p>}
          </div>
        ))}
      </div>
      {log.baseline.length >= 2 && log.revision.length >= 2 && (
        <p className="wind-trial-delta">
          {log.sameConditions
            ? `${zh ? '第二版平均距离变化' : 'Change in mean distance'} · ${means[1]! - means[0]! >= 0 ? '+' : ''}${(means[1]! - means[0]!).toFixed(2)} m`
            : (zh ? '先确认两版的试跑条件，再解释距离变化。' : 'Confirm both versions used the same conditions before interpreting the difference.')}
        </p>
      )}
    </section>
  );
}

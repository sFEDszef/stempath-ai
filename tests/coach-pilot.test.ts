import {afterEach,expect,it,vi} from 'vitest';
import {demoTasks} from '@/data/tasks';
import {loadTask} from '@/lib/stem/tasks';
import {platformFetch} from '@/lib/persistence/client';
import {requestReadiness,parseReadiness} from '@/lib/stem/readiness';
import {shouldPromptReady} from '@/lib/stem/readyPrompt';
import {rubricRequest} from './progression-fixtures';

const task=loadTask({...demoTasks[0],taskRevision:3,progressionCriteria:{...demoTasks[0].progressionCriteria,minimumMeaningfulTurnsPerStage:2}});
const answers=['我要用给的纸板和轮子做风力小车。','用风吹小车，跑到至少3米就算成功。'];
afterEach(()=>vi.unstubAllGlobals());
it('prompts only the new assignment after two complete answers',()=>{
 for(const t of [task,demoTasks[0]]){
  const a=requestReadiness(rubricRequest('understand',t,answers));
  expect(shouldPromptReady('understand','understand',[],undefined,parseReadiness(a,'understand','DEMO')!)).toBe(t===task);
 }
});
it.each([['我不知道怎么做小车。'],['我不明白风是怎么推车的。'],['现在懂了，但还是搞不清帆怎么动。'],['I am still confused about wind.']])('pauses on confusion: %s',message=>{
 expect(requestReadiness(rubricRequest('understand',task,[...answers,message])).ready).toBe(false);
});
it('does not mistake a prediction for a build',()=>{
 expect(requestReadiness(rubricRequest('build',task,['我准备装轮子。','我猜小车会跑4米。'])).ready).toBe(false);
});
it('recovers a transient read and never replays a write',async()=>{
 const f=vi.fn().mockRejectedValue(new TypeError('Failed to fetch')).mockRejectedValueOnce(new TypeError()).mockResolvedValueOnce(Response.json({ok:true}));
 vi.stubGlobal('fetch',f);
 await expect(platformFetch('session')).resolves.toEqual({ok:true});
 await expect(platformFetch('projects','POST',{})).rejects.toMatchObject({status:0});
 expect(f).toHaveBeenCalledTimes(3);
});

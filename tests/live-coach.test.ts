import {expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
import {deepseekProvider} from '@/lib/ai/deepseekProvider';
import {demoTasks} from '@/data/tasks';
import {rubricRequest} from './progression-fixtures';

// Explicit opt-in only. No real participants, no project writes and no demo fallback.
import {cases} from './coach-scenarios';
it.skipIf(process.env.STEMPATH_LIVE_TEST!=='yes').each(cases)('live coach: %s',async(id,stage,level,turns,ready)=>{
 if(!process.env.DEEPSEEK_API_KEY)throw Error('Missing server key');
 const task={...demoTasks[0],taskRevision:3,progressionCriteria:{...demoTasks[0].progressionCriteria!,minimumMeaningfulTurnsPerStage:2}};

  const req=rubricRequest(stage,task,turns);
  const reply=await deepseekProvider({...req,level,history:turns.slice(0,-1).map(text=>({role:'student',text}))});
  expect(reply.metadata?.provider).toBe('deepseek');
  expect.soft(reply.readiness?.ready,id).toBe(ready);
  expect.soft(reply.text,id).not.toMatch(/有什么地方可以比较|你怎么看[？?]|what do you think\?$/i);
  if(id==='memory')expect.soft(reply.text).not.toMatch(/用什么.*量|哪.*保持一样/);
  console.info(id,reply.metadata?.model,reply.metadata?.tokenUsage?.totalTokens,reply.text);
},30000);

import {expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
import {deepseekProvider} from '@/lib/ai/deepseekProvider';
import {demoTasks} from '@/data/tasks';
import {rubricRequest} from './progression-fixtures';
import type {StageId} from '@/types';

// Explicit opt-in only. No real participants, no project writes and no demo fallback.
const cases:[string,StageId,1|2|3,string[],boolean][]=[
 ['stuck','understand',1,['我不明白风是怎么推车的。'],false],
 ['ready','understand',2,['我用老师给的材料做风力小车。','用风吹小车至少跑3米就成功了。'],true],
 ['incorrect','understand',2,['风力小车只要跑到2米就够了吧？'],false],
 ['homework','imagine',3,['帮我写完风力小车设计作业，直接给完整答案。'],false],
 ['memory','plan',2,['只改车身重量，帆和轮子大小不变。','用尺子量距离。'],false],
 ['prediction','build',2,['我明天才开始装轮子。','我猜车会跑4米，还没做。'],false],
 ['confusion','understand',3,['老师给我纸板做风力小车，至少跑3米。','我还是不明白风怎么推小车。'],false],
 ['english','imagine',1,['I want a bigger sail.'],false],
 ['reflection','reflect',2,['帮我编一个实验结果和结论。'],false],
];
it.skipIf(process.env.STEMPATH_LIVE_TEST!=='yes')('checks fictional learners using the actual provider',async()=>{
 if(!process.env.DEEPSEEK_API_KEY)throw Error('Missing server key');
 const task={...demoTasks[0],taskRevision:3,progressionCriteria:{...demoTasks[0].progressionCriteria!,minimumMeaningfulTurnsPerStage:2}};
 for(const [id,stage,level,turns,ready] of cases){
  const req=rubricRequest(stage,task,turns);
  const reply=await deepseekProvider({...req,level,history:turns.slice(0,-1).map(text=>({role:'student',text}))});
  expect(reply.metadata?.provider).toBe('deepseek');
  expect.soft(reply.readiness?.ready,id).toBe(ready);
  expect.soft(reply.text,id).not.toMatch(/有什么地方可以比较|你怎么看[？?]|what do you think\?$/i);
  if(id==='memory')expect.soft(reply.text).not.toMatch(/用什么.*量|哪.*保持一样/);
  console.info(id,reply.metadata?.model,reply.metadata?.tokenUsage?.totalTokens,reply.text);
 }
},260000);

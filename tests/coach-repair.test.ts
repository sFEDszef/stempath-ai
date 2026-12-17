import {expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
import {pedagogicallyValid} from '@/lib/ai/deepseekProvider';
import {youngReply} from '@/lib/stem/youngLearner';
import {demoTasks} from '@/data/tasks';
import {rubricRequest} from './progression-fixtures';
import {cases} from './coach-scenarios';

const task={...demoTasks[0],taskRevision:3,progressionCriteria:{...demoTasks[0].progressionCriteria!,minimumMeaningfulTurnsPerStage:2}};
it.each(cases)('validates local repair: %s',(id,stage,level,turns)=>{
 const req={...rubricRequest(stage,task,turns),level,history:turns.slice(0,-1).map(text=>({role:'student' as const,text}))};
 const text=youngReply(req,id!=='english');
 expect.soft(pedagogicallyValid(text,req),text).toBe(true);
 if(id==='memory')expect(text).not.toMatch(/用什么.*量|哪.*保持一样/);
});

it('asks for the missing sequence, then accepts a complete plan',()=>{
 const turns=['车的帆大小一样，轮子大小一样，但车身重量不同','用尺子量距离。'];
 const req=rubricRequest('plan',task,turns);
 expect(youngReply(req,true)).toContain('顺序');
 expect(pedagogicallyValid('想想小车。两次小车测试里哪一样东西要保持一样？',req)).toBe(false);
 turns.push('先画起点线让小车出发，再标记停下的位置量距离。');
 expect(youngReply(rubricRequest('plan',task,turns),true)).toContain('下一阶段');
});

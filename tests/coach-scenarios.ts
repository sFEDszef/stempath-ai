import type {StageId} from '@/types';
export const cases:[string,StageId,1|2|3,string[],boolean][]=[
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

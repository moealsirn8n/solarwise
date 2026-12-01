export const taskPriorities=['URGENT','HIGH','NORMAL','LOW'] as const;
export function priorityRank(p:unknown){const n=taskPriorities.indexOf(p as typeof taskPriorities[number]);return n<0?taskPriorities.indexOf('NORMAL'):n;}
export function compareTasks(a:{priority?:string,dueDate?:string|null},b:{priority?:string,dueDate?:string|null}){return priorityRank(a.priority)-priorityRank(b.priority)||(a.dueDate||'9999').localeCompare(b.dueDate||'9999');}

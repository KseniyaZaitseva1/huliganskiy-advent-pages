import {appendFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {YEAR,isUnlocked} from '../lib/domain.mjs';

const stateUrl='https://kseniyazaitseva1.github.io/huliganskiy-advent-pages/api/state.json';
export const expectedDays=now=>Array.from({length:31},(_,i)=>i+1).filter(day=>isUnlocked(day,now));
export function needsPublication(state,now){
 return state?.year!==YEAR||JSON.stringify(state.publishedDays)!==JSON.stringify(expectedDays(now));
}
export async function checkRelease({now=Date.now(),force=false,fetchState=async()=>{
 const response=await fetch(stateUrl+'?check='+now,{cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw new Error('Published state is unavailable');
 return response.json();
}}={}){
 if(force)return {publish:true,reason:'source-update'};
 try{return {publish:needsPublication(await fetchState(),now),reason:'release-check'};}
 catch{return {publish:true,reason:'state-unavailable'};}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const result=await checkRelease({force:process.env.FORCE_PUBLISH==='true'});
 if(process.env.GITHUB_OUTPUT)await appendFile(process.env.GITHUB_OUTPUT,'publish='+result.publish+'\n');
 console.log(JSON.stringify(result));
}

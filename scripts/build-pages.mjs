import{applyKickoffs,publishedKickoffs}from'./fixture-times.mjs';
import{athensDay,shiftDay}from'../dist/core.js';
import{readdir,copyFile,mkdir,writeFile,readFile}from'node:fs/promises';
import path from'node:path';
import{buildDailySchedule}from'./build-daily-schedule.mjs';
import{buildTVGuide}from'./build-tv-guide.mjs';
import{reconcileVerifiedFixtures}from'../dist/verified-fixtures.js';
const root=path.resolve(new URL('..',import.meta.url).pathname.replace(/^\/(?=[A-Za-z]:)/,''));
async function copy(dir,relative=''){await mkdir(path.join(root,'docs',relative),{recursive:true});for(const entry of await readdir(dir,{withFileTypes:true})){if(['server','.openai'].includes(entry.name)||entry.name.includes('-personal-'))continue;const rel=path.join(relative,entry.name);if(entry.isDirectory())await copy(path.join(dir,entry.name),rel);else await copyFile(path.join(dir,entry.name),path.join(root,'docs',rel));}}
const folder=new URL('../dist/snapshots/',import.meta.url);
const anchor=athensDay(new Date(JSON.parse(await readFile(new URL('source-health.json',folder))).checkedAt));
const events=await publishedKickoffs(folder,anchor);
for(const id of ['sl','ligue1','volley-m','seriea','laliga','europa','bund','el']){
 const file=path.join(root,'dist/snapshots',id+'-2026-27.json'),raw=await readFile(file,'utf8'),payload=JSON.parse(raw);
 const matches=applyKickoffs(id,reconcileVerifiedFixtures(id,payload.matches),events);
 if(JSON.stringify(matches)!==JSON.stringify(payload.matches))await writeFile(file,JSON.stringify({...payload,matches}));
}
const guide=await buildTVGuide();
const days=Object.fromEntries(Object.entries(guide.days).filter(([date])=>date>=shiftDay(anchor,-2)&&date<=shiftDay(anchor,7)));
await writeFile(new URL('tv-recent.json',folder),JSON.stringify({season:guide.season,days})+'\n');
await buildDailySchedule(guide);await copy(path.join(root,'dist'));await writeFile(path.join(root,'docs','.nojekyll'),'');console.log('GitHub Pages assets prepared in docs/');

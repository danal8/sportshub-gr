import{readdir,copyFile,mkdir,writeFile,readFile}from'node:fs/promises';
import path from'node:path';
import{buildDailySchedule}from'./build-daily-schedule.mjs';
import{buildTVGuide}from'./build-tv-guide.mjs';
import{reconcileVerifiedFixtures}from'../dist/verified-fixtures.js';
const root=path.resolve(new URL('..',import.meta.url).pathname.replace(/^\/(?=[A-Za-z]:)/,''));
async function copy(dir,relative=''){await mkdir(path.join(root,'docs',relative),{recursive:true});for(const entry of await readdir(dir,{withFileTypes:true})){if(['server','.openai'].includes(entry.name)||entry.name.includes('-personal-'))continue;const rel=path.join(relative,entry.name);if(entry.isDirectory())await copy(path.join(dir,entry.name),rel);else await copyFile(path.join(dir,entry.name),path.join(root,'docs',rel));}}
for(const id of ['sl','ligue1','volley-m','seriea','laliga','europa','bund','el']){
 const file=path.join(root,'dist/snapshots',id+'-2026-27.json'),raw=await readFile(file,'utf8'),payload=JSON.parse(raw);
 const matches=reconcileVerifiedFixtures(id,payload.matches);
 if(JSON.stringify(matches)!==JSON.stringify(payload.matches))await writeFile(file,JSON.stringify({...payload,matches}));
}
await buildDailySchedule();await buildTVGuide();await copy(path.join(root,'dist'));await writeFile(path.join(root,'docs','.nojekyll'),'');console.log('GitHub Pages assets prepared in docs/');

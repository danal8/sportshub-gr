import test from 'node:test';
import assert from 'node:assert/strict';
import {parseFlashscore} from '../dist/flashscore.js';
test('SL2 relay resolves official and live names for both December 7 finals',()=>{
 const date='2026-12-07', checkedAt='2026-12-07T16:09:43Z';
 const fixtures=[
  {id:'sl2-2627109',competition:'sl2',date,home:'ΝΕΣΤΟΣ ΧΡΥΣΟΥΠΟΛΗΣ',away:'ΑΠΟΛΛΩΝ ΚΑΛΑΜΑΡΙΑΣ'},
  {id:'sl2-2627110',competition:'sl2',date,home:'ΠΥΡΓΟΣ',away:'ATHENS KALLITHEA'},
 ];
 const kickoff=Date.parse(date+'T13:00:00Z')/1000;
 const row=(id,home,away,hs,as)=>`~AA÷${id}¬AD÷${kickoff}¬AB÷3¬AC÷3¬AE÷${home}¬AF÷${away}¬AG÷${hs}¬AH÷${as}¬`;
 const feed='SA÷1¬~ZA÷ΕΛΛΑΔΑ: Super League 2¬ZL÷/football/greece/super-league-2/¬'+row('zuNEwWxf','Νέστος Χρυσούπολης','Απόλλων Καλαμαριάς 1926',3,0)+row('8hLMyA76','Π.Α.Σ. Πύργος','Καλλιθέα',1,1);
 const r=parseFlashscore(feed,fixtures,{sport:1,date,checkedAt});
 assert.deepEqual(r.unmatched,[]);
 assert.deepEqual(r.entries.map(x=>[x.id,x.scoreState,x.score]),fixtures.map((x,i)=>[x.id,'final',i?[1,1]:[3,0]]));
});

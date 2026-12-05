import test from 'node:test';
import assert from 'node:assert/strict';
import {publishHighlightFile} from '../scripts/highlight-publication.mjs';

const path='highlights-2026-27.json',branch='gbl-live-data',repository='danal8/sportshub-gr';
const sha='a'.repeat(40),nextSha='b'.repeat(40);
const tree=(sha)=>JSON.stringify({truncated:false,tree:[{path,type:'blob',sha,size:900000}]});

test('publishes a large catalogue using tree metadata without downloading the old file',()=>{
 const payload={video:'x'.repeat(900000)};
 const calls=[];
 publishHighlightFile({repository,branch,path,payload,exec:(command,args,options)=>{
  calls.push([command,args]);
  if(args[1]==='repos/'+repository+'/git/trees/'+branch)return tree(sha);
  assert.deepEqual(args,['api','--method','PUT','repos/'+repository+'/contents/'+path,'--silent','--input','-']);
  const request=JSON.parse(options.input);
  assert.equal(request.sha,sha);assert.equal(request.branch,branch);
  assert.deepEqual(JSON.parse(Buffer.from(request.content,'base64')),payload);
 }});
 assert.equal(calls.length,2);
});

test('retries a rejected write with a fresh SHA',()=>{
 const used=[];let reads=0;
 publishHighlightFile({repository,branch,path,payload:{},exec:(_cmd,args,options)=>{
  if(args[1]!=='--method')return tree(reads++===0?sha:nextSha);
  used.push(JSON.parse(options.input).sha);
  if(used.length===1)throw Object.assign(Error(),{stderr:'gh: conflict (HTTP 409)'});
 }});
 assert.deepEqual(used,[sha,nextSha]);
});

test('never tries to write blindly if the metadata lookup fails',()=>{
 let attempts=0;
 assert.throws(()=>publishHighlightFile({repository,branch,path,payload:{},exec:(_cmd,args)=>{
  assert.notEqual(args[1],'--method');attempts++;
  throw Object.assign(Error(),{stderr:'gh: service unavailable (HTTP 503)'});
 }}),/read branch tree: HTTP 503/);
 assert.equal(attempts,3);
});

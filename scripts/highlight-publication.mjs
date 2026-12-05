import {execFileSync} from 'node:child_process';

function failureCode(error){
 const status=String(error?.stderr||'').match(/\bHTTP\s+(\d{3})\b/i)?.[1];
 return status?'HTTP '+status:error?.code==='ENOBUFS'?'output limit exceeded':
 typeof error?.status==='number'?'exit '+error.status:'invalid or unavailable response';
}

export function publishHighlightFile({repository,branch,path,payload,exec=execFileSync}){
 const endpoint='repos/'+repository;
 const treeEndpoint=endpoint+'/git/trees/'+encodeURIComponent(branch);
 const options={encoding:'utf8',stdio:['pipe','pipe','pipe']};
 const content=Buffer.from(JSON.stringify(payload)).toString('base64');
 let failure;
 for(let attempt=0;attempt<3;attempt++){
  let stage='read branch tree';
  try{
   // Use metadata only. The Contents endpoint returns the whole base64 file
   // along with its SHA and can exceed Node's subprocess output buffer.
   const tree=JSON.parse(exec('gh',['api',treeEndpoint],options));
   if(tree.truncated!==false||!Array.isArray(tree.tree))throw Error('Incomplete branch tree');
   const entry=tree.tree.find(row=>row.path===path);
   if(entry&&(entry.type!=='blob'||!/^[a-f0-9]{40}$/.test(entry.sha)))throw Error('Invalid file metadata');
   stage='write file';
   const input=JSON.stringify({branch,message:'Refresh verified highlights and coverage',content,...(entry?{sha:entry.sha}:{})});
   exec('gh',['api','--method','PUT',endpoint+'/contents/'+path,'--silent','--input','-'],{...options,input});
   return;
  }catch(error){failure=stage+': '+failureCode(error);}
 }
 throw Error('Highlights publication failed after 3 attempts for '+path+' ('+failure+')');
}

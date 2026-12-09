'use strict';
// Run each standard browser audit in its own child process even when an
// earlier one fails. A red audit is never converted into a successful suite.
const {spawnSync}=require('node:child_process');
const path=require('node:path'),fs=require('node:fs');
const files=require('./browser-suite.json'),root=path.resolve(__dirname,'..');
const results=[];
for(const file of files){
 const start=Date.now();
 console.log('\n=== '+file+' ===');
 const child=spawnSync(process.execPath,[file],{cwd:root,stdio:'inherit',env:process.env});
 const result={test:file,exitCode:child.status,signal:child.signal,error:child.error?.message||null,elapsedMs:Date.now()-start,passed:child.status===0&&!child.error};
 results.push(result);
 console.log('=== '+(result.passed?'PASS':'FAIL')+' '+file+' ('+result.elapsedMs+' ms) ===');
 if(process.env.KD_BROWSER_SUITE_REPORT)fs.writeFileSync(process.env.KD_BROWSER_SUITE_REPORT,JSON.stringify(results,null,2)+'\n');
}
const failed=results.filter(r=>!r.passed);
console.log('\nBrowser suite: '+(results.length-failed.length)+'/'+results.length+' passed.');
if(failed.length){console.log('Failed: '+failed.map(r=>r.test).join(', '));process.exitCode=1;}

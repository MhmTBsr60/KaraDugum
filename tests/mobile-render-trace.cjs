'use strict';

const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const assert=require('node:assert/strict');

const digest=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');

async function start(cdp,page) {
  await cdp.send('Tracing.start',{
    transferMode:'ReturnAsStream',streamFormat:'json',streamCompression:'gzip',
    traceConfig:{
      recordMode:'recordContinuously',traceBufferSizeInKb:524288,
      includedCategories:['toplevel','devtools.timeline','blink.user_timing','v8']
    }
  });
  return page.evaluate(()=>{
    window.__soakInput=[];
    performance.mark('kd-soak-start');
    return performance.getEntriesByName('kd-soak-start')[0].startTime;
  });
}

async function finish(cdp,page,out,anchor,metricStart,saved) {
  const meta=await page.evaluate(({anchor,metricStart})=>{
    performance.mark('kd-soak-end');
    return {anchor,input:__soakInput,tasks:__phoneMetrics.longTasks.slice(metricStart.longTaskIndex)};
  },{anchor,metricStart});
  const done=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve));
  await cdp.send('Tracing.end');
  const trace=await done;
  assert(!trace.dataLossOccurred,'CDP reported lost trace events');
  const file=fs.openSync(path.join(out,'soak-trace.json.gz'),'w');
  try {
    let chunk;
    do {
      chunk=await cdp.send('IO.read',{handle:trace.stream,size:1024*1024});
      fs.writeSync(file,Buffer.from(chunk.data,chunk.base64Encoded?'base64':'utf8'));
    } while(!chunk.eof);
  } finally {
    fs.closeSync(file);
    await cdp.send('IO.close',{handle:trace.stream});
  }
  fs.writeFileSync(path.join(out,'trace-meta.json'),JSON.stringify(meta));
  assert.equal(meta.input.length,2000);
  return {inputSequenceSha256:digest(meta.input),finalBoardSha256:digest(saved)};
}

module.exports={start,finish};

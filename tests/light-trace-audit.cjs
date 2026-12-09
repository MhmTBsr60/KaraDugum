'use strict';
// The retired diagnostic renderer remains independently executable on its original fixture.
if(process.argv.includes('--legacy-tap-light')){
 require('./light-trace-audit-legacy.cjs');
}else{
 require('./current-light-probes.cjs').run('input').catch(error=>{console.error(error);process.exitCode=1});
}

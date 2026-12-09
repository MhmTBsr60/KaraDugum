'use strict';
// The retired diagnostic renderer remains independently executable on its original fixture.
if(process.argv.includes('--legacy-tap-light')){
 require('./light-visible-audit-legacy.cjs');
}else{
 require('./current-light-probes.cjs').run('pixels').catch(error=>{console.error(error);process.exitCode=1});
}

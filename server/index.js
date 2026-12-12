import 'dotenv/config';
import { configProblems } from './config.js';
const problems=configProblems();
if(problems.length){console.error('Refusing to start in production:\n - '+problems.join('\n - '));process.exit(1);}
const { createApp }=await import('./app.js');
const { db }=await import('./db.js');
const { pruneAudit }=await import('./audit.js');
const { log }=await import('./logger.js');
pruneAudit();
const port=Number(process.env.PORT||4179);
const server=createApp().listen(port,'0.0.0.0',()=>log('info','listening',{port,env:process.env.NODE_ENV||'development'}));
let closing=false;
function shutdown(signal){
 if(closing)return;closing=true;log('info','shutting down',{signal});
 const force=setTimeout(()=>{log('error','forced exit after timeout');process.exit(1);},10000);force.unref();
 server.close(()=>{try{db.pragma('wal_checkpoint(TRUNCATE)');db.close();}catch{}process.exit(0);});
}
process.on('SIGTERM',()=>shutdown('SIGTERM'));process.on('SIGINT',()=>shutdown('SIGINT'));
process.on('unhandledRejection',e=>log('error','unhandledRejection',{message:String(e?.message||e)}));

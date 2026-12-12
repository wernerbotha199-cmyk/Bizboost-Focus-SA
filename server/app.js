import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import router from './routes.js';
import { csrf } from './csrf.js';
import { db } from './db.js';
import { requestLogger, log } from './logger.js';
import { auditAdmin, auditAuth } from './audit.js';
import { loginThrottle } from './loginThrottle.js';
import { trustProxySetting } from './config.js';

export function createApp() {
 const app=express();
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
 app.set('trust proxy',trustProxySetting());
 app.disable('x-powered-by');
 app.use(requestLogger);
 app.use(helmet({crossOriginResourcePolicy:{policy:'cross-origin'},contentSecurityPolicy:false}));
 app.use((req,res,next)=>{res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=(), payment=()');next();});
 app.use(cors({origin:process.env.APP_ORIGIN||'http://localhost:5173',credentials:true}));
 app.use(express.json({limit:'1mb'}));app.use(cookieParser());
 app.get('/api/ready',(req,res)=>{try{db.prepare('SELECT 1').get();res.json({ok:true,db:'up'});}catch{res.status(503).json({ok:false,db:'down'});}});
 app.use('/api/auth',rateLimit({windowMs:15*60*1000,limit:process.env.NODE_ENV==='test'?1000:30,standardHeaders:true,legacyHeaders:false}),loginThrottle,auditAuth);
 app.use('/api/admin',auditAdmin);
 app.use('/api',rateLimit({windowMs:60*1000,limit:process.env.NODE_ENV==='test'?100000:300,standardHeaders:true,legacyHeaders:false}),csrf,router);
 if(process.env.NODE_ENV==='production'){
  const dist=path.join(root,'dist');app.use(express.static(dist));app.get('*',(req,res)=>res.sendFile(path.join(dist,'index.html')));
 }
 app.use((err,req,res,next)=>{if(err?.name==='ZodError')return res.status(400).json({error:'Please check the submitted fields.',details:err.issues?.map(x=>({field:x.path.join('.'),message:x.message}))});log('error','unhandled',{id:req.id,message:err?.message,stack:process.env.NODE_ENV==='production'?undefined:err?.stack});res.status(500).json({error:process.env.NODE_ENV==='production'?'An unexpected server error occurred.':'Server error: '+err.message});});
 return app;
}

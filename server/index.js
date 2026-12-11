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
const app=express();
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
app.disable('x-powered-by');
app.use(helmet({crossOriginResourcePolicy:{policy:'cross-origin'},contentSecurityPolicy:false}));
app.use(cors({origin:process.env.APP_ORIGIN||'http://localhost:5173',credentials:true}));
app.use(express.json({limit:'1mb'}));app.use(cookieParser());
app.use('/api/auth',rateLimit({windowMs:15*60*1000,limit:30,standardHeaders:true,legacyHeaders:false}));
app.use('/api',rateLimit({windowMs:60*1000,limit:300,standardHeaders:true,legacyHeaders:false}),csrf,router);
if(process.env.NODE_ENV==='production'){
 const dist=path.join(root,'dist');app.use(express.static(dist));app.get('*',(req,res)=>res.sendFile(path.join(dist,'index.html')));
}
app.use((err,req,res,next)=>{if(err?.name==='ZodError')return res.status(400).json({error:'Please check the submitted fields.',details:err.issues?.map(x=>({field:x.path.join('.'),message:x.message}))});console.error(err);res.status(500).json({error:process.env.NODE_ENV==='production'?'An unexpected server error occurred.':'Server error: '+err.message});});
if(process.env.NODE_ENV==='production'&&(!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32))throw new Error('Set a JWT_SECRET of at least 32 characters before production start.');
const port=Number(process.env.PORT||4179);app.listen(port,'0.0.0.0',()=>console.log(`BizBoost SA API listening on http://localhost:${port}`));

import {MongoMemoryServer} from 'mongodb-memory-server';
import mongoose from 'mongoose';
import {randomBytes} from 'node:crypto';
import {mkdirSync,existsSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {User} from '../src/modules/shared/models/User.js';
import {PingpongPlayer} from '../src/modules/projects/pingpong/models/pingpongPlayer.model.js';
import bcrypt from 'bcrypt';

const dbPath=resolve('.locale/db');
mkdirSync(dbPath,{recursive:true});
const keyFile='.locale/password.txt';
if(!existsSync(keyFile))writeFileSync(keyFile,randomBytes(12).toString('hex'),{mode:0o600,flag:'wx'});
const password=readFileSync(keyFile,'utf8').trim();
const mfaFile='.locale/mfa.key';if(!existsSync(mfaFile))writeFileSync(mfaFile,randomBytes(32).toString('hex'),{mode:0o600});process.env.MFA_KEY=readFileSync(mfaFile,'utf8').trim();process.env.PUBLIC_URL='http://localhost:8080';
const backupKeyFile=".locale/backup.key";
if(!existsSync(backupKeyFile))writeFileSync(backupKeyFile,randomBytes(32).toString("hex"),{mode:0o600,flag:"wx"});
process.env.BACKUP_DIR=resolve(".locale/backup");process.env.BACKUP_KEY=readFileSync(backupKeyFile,"utf8").trim();
const projects=['spese','pingpong','valigia','regali','sanremo','frigo','appunti','tombola'];
console.log('Avvio MongoDB locale. Al primo avvio viene scaricato il server.');
const mongo=await MongoMemoryServer.create({binary:{version:'7.0.24'},instance:{dbPath,ip:'127.0.0.1',storageEngine:'wiredTiger',args:process.platform==='win32'?[]:['--nounixsocket']}});
const children=[];
let closing=false;
async function stop(code=0){
 if(closing)return;
 closing=true;
 for(const p of children)if(p.exitCode===null)p.kill();
 await mongoose.disconnect();
 await mongo.stop({doCleanup:false,force:false});
 process.exit(code);
}
for(const s of ['SIGINT','SIGTERM'])process.on(s,()=>stop());
try{
 const uri=mongo.getUri('albi_demo');
 await mongoose.connect(uri);
 const passwordHash=await bcrypt.hash(password,10);
 for(const username of ['Ada','Leo','Mia','Teo','Admin']){
   const email=username.toLowerCase()+'@albi.test';
   const user=await User.findOneAndUpdate({email},{$setOnInsert:{email,passwordHash,role:username==='Admin'?'admin':'user',allowedProjects:projects,projectRoles:Object.fromEntries(projects.map(p=>[p,username==='Admin'?'admin':'editor']))}},{upsert:true,returnDocument:'after'});
   if(!user.allowedProjects.includes("appunti") && !user.projectRoles?.has("appunti")) await User.updateOne({_id:user._id},{$addToSet:{allowedProjects:"appunti"},$set:{"projectRoles.appunti":username==="Admin"?"admin":"editor"}});
   if(!user.allowedProjects.includes("tombola") && !user.projectRoles?.has("tombola")) await User.updateOne({_id:user._id},{$addToSet:{allowedProjects:"tombola"},$set:{"projectRoles.tombola":username==="Admin"?"admin":"editor"}});
   if(username!=='Admin')await PingpongPlayer.updateOne({userId:user._id},{$setOnInsert:{userId:user._id,username}},{upsert:true});
 }
 await mongoose.disconnect();
 function run(cwd,file,env){
   const p=spawn(process.execPath,[file],{cwd,stdio:'inherit',env:{...process.env,NODE_ENV:'development',ALBI_BIND:'127.0.0.1',FRONTEND_URL:'',...env}});
   children.push(p);
   p.on('exit',()=>stop(1));
 }
 run('suite/backend','src/server.js',{MONGO_URI:uri,PORT:'8080',ALBI_WEB_DIR:resolve('suite/apps/hub-frontend/dist/hub-frontend/browser'),CORS_ORIGIN:'http://127.0.0.1:8080,http://localhost:8080',JWT_ACCESS_SECRET:randomBytes(44).toString('hex'),JWT_REFRESH_SECRET:randomBytes(44).toString('hex')});
 run('gioco','server.js',{MONGODB_URI:mongo.getUri('gioco_demo'),PORT:'3000'});
 const root='http://localhost:8080';
 for(const url of [root+'/health','http://127.0.0.1:3000/healthz']){
   for(let i=0;i<60;i++){
     if(await fetch(url).then(r=>r.ok).catch(()=>false))break;
     if(i===59)throw Error('Server non raggiungibile');
     await new Promise(r=>setTimeout(r,500));
   }
 }
 console.log('\nALBI pronta · '+root+'\nUtenti demo: ada@albi.test, leo@albi.test, mia@albi.test, teo@albi.test, admin@albi.test\nPassword locale: '+password+'\nPer fermare usa Ctrl+C');
 if(process.platform==='win32')spawn('cmd.exe',['/c','start','',root]);
}catch(e){console.error(e.message);await stop(1)}

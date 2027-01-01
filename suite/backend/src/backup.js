import {randomBytes,createCipheriv,createDecipheriv} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {mkdir,readFile,writeFile,rename,readdir,unlink} from 'node:fs/promises';
import {join} from 'node:path';
import mongoose from 'mongoose';
const {EJSON}=mongoose.mongo.BSON;
function key(secret){
 if(!/^[a-f0-9]{64}$/i.test(secret||''))throw Error('BACKUP_KEY deve contenere 64 caratteri esadecimali');
 return Buffer.from(secret,'hex');
}
export async function snapshot(db,dir,secret){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(secret),iv);
 const tables=[];
 for(const {name} of await db.listCollections({type:'collection'}).toArray()){
  if(name.startsWith('vault.')||name==='calendarconsents'||name.startsWith('system.')||['push_devices','access_sessions','ncc_rooms'].includes(name))continue;
  const c=db.collection(name);
  const rows=await c.find({}).toArray();
  if(name==='users')for(const r of rows){delete r.resetHash;delete r.resetUntil}
  tables.push({name,rows,indexes:(await c.indexes()).filter(x=>x.name!=='_id_')});
 }
 const content=gzipSync(EJSON.stringify(tables,{relaxed:false}));
 const ct=Buffer.concat([cipher.update(content),cipher.final()]);
 await mkdir(dir,{recursive:true,mode:0o700});
 const path=join(dir,'albi-'+new Date().toISOString().replaceAll(':','-')+'.enc');
 await writeFile(path+'.tmp',Buffer.concat([iv,cipher.getAuthTag(),ct]),{mode:0o600,flag:'wx'});
 await rename(path+'.tmp',path);
 const files=(await readdir(dir)).filter(n=>/^albi-\d{4}-\d\d-\d\dT[\d.-]+Z\.enc$/.test(n)).sort();
 for(const old of files.slice(0,-14))await unlink(join(dir,old));
 return path;
}
export async function restore(db,path,secret){
 const buf=await readFile(path);
 const dec=createDecipheriv('aes-256-gcm',key(secret),buf.subarray(0,12));
 dec.setAuthTag(buf.subarray(12,28));
 const tables=EJSON.parse(gunzipSync(Buffer.concat([dec.update(buf.subarray(28)),dec.final()])).toString());
 if((await db.listCollections().toArray()).length)throw Error('Destinazione non vuota');
 let total=0;
 for(const {name,rows,indexes} of tables){
  const c=await db.createCollection(name);
  if(rows.length)await c.insertMany(rows);
  for(const {key,v,ns,...options} of indexes)await c.createIndex(key,options);
  if(await c.countDocuments()!==rows.length)throw Error('Verifica fallita: '+name);
  total+=rows.length;
 }
 return total;
}

export async function daily(db,secret){
 const {mkdtemp,rm}=await import('node:fs/promises');
 const {tmpdir}=await import('node:os');
 const {pipeline}=await import('node:stream/promises');
 const {createReadStream}=await import('node:fs');
 const vault=new mongoose.mongo.GridFSBucket(db,{bucketName:'vault'});
 const day=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Rome'});
 const filename='albi-'+day+'.enc';
 if(await db.collection('vault.files').findOne({filename}))return;
 const dir=await mkdtemp(join(tmpdir(),'albi-'));
 try{
   const path=await snapshot(db,dir,secret);
   await pipeline(createReadStream(path),vault.openUploadStream(filename));
   const files=await vault.find({}).sort({uploadDate:-1}).skip(7).toArray();
   for(const file of files)await vault.delete(file._id);
 }finally{await rm(dir,{recursive:true,force:true})}
}

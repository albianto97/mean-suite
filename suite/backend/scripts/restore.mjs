import 'dotenv/config';
import mongoose from 'mongoose';
import {restore} from '../src/backup.js';
if(!process.env.RESTORE_URI||!process.argv[2])throw Error('Indicare RESTORE_URI e il percorso del file .enc');
const client=await mongoose.mongo.MongoClient.connect(process.env.RESTORE_URI);
try{console.log('Documenti ripristinati',await restore(client.db(),process.argv[2],process.env.BACKUP_KEY))}finally{await client.close()}

import mongoose from 'mongoose';
import {User} from './modules/shared/models/User.js';

// A shared resource needs an ownership decision. Never cascade to another member.
export async function closePersonal(user,sv){
 const id=user.id;
 const model=name=>mongoose.model(name);
 return mongoose.connection.transaction(async session=>{
   const shared=[
    ['Family',{'members.uid':id,'members.1':{$exists:true}}],
    ['AlbiBook',{members:id,'members.1':{$exists:true}}],
    ['Wallet',{members:id,'members.1':{$exists:true}}],
    ...['SantaExchange','GroupGift','League'].map(k=>[k,{members:id}]),
    ['ValigiaTrip',{$or:[{userId:id,'sharedWith.0':{$exists:true}},{'sharedWith.userId':id}]}],
    ['RegaliGiftReservation',{$or:[{userId:id},{productOwner:id}]}],
   ];
   for(const [name,filter] of shared){
     if(await model(name).exists(filter).session(session))return false;
   }
   if(await mongoose.connection.collection('frigo_products').findOne({$or:[{owner:user._id,'sharedWith.0':{$exists:true}},{'sharedWith.userId':user._id}]},{session}))return false;
   const deleted=await User.deleteOne({_id:id,role:'user',passwordHash:user.passwordHash,$or:sv===0?[{sessionVersion:0},{sessionVersion:{$exists:false}}]:[{sessionVersion:sv}]}).session(session);
   if(!deleted.deletedCount)throw Error('Account changed');
   const scopes=[
    ...['PersonalProfile','Factor','CalendarLink','AlertOptions','AccountRemoval'].map(k=>[k,{_id:id}]),
    ...['CalendarConsent','SecurityKey','AccessSession'].map(k=>[k,{uid:id}]),
    ...['PersonalNote','SpeseBudget','SpeseRecurringMovement','Notification','PushDevice','Birthday','Barcode','TrashItem','UserPreferences','ValigiaTrip','SanremoAdvancedPrediction'].map(k=>[k,{userId:id}]),
    ...['Family','AlbiBook','ScoreSheet','Wallet','RegaliGiftProduct','RegaliEvent','RegaliWishlist'].map(k=>[k,{owner:id}]),
    ['ScoreConsent',{$or:[{player:id},{owner:id}]}],
    ['Friend',{$or:[{requester:id},{recipient:id}]}]
   ];
   for(const [name,filter] of scopes)await model(name).deleteMany(filter).session(session);
   await model('Family').updateMany({'invites.email':user.email},{$pull:{invites:{email:user.email}}},{session});
   const db=mongoose.connection;
   for(const collection of ['spese_movements','spese_accounts','spese_recurring']){
     await db.collection(collection).deleteMany({userId:{$in:[id,user._id]}},{session});
   }
   await db.collection('access_requests').deleteMany({user:user._id},{session});
   await db.collection('frigo_products').deleteMany({owner:user._id},{session});
   return true
 })
}

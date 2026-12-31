// February 2027 in Rome is CET. Read-time evaluation also works after Render sleeps.
export function scheduled(night,now=Date.now()){
 if(!night)return null;
 const n=night.number;
 const opensAt=night.opensAt||'2027-02-'+(15+n)+'T20:00';
 const closesAt=night.closesAt||'2027-02-'+(16+n)+'T04:00';
 const mode=night.mode||'auto';
 const status=mode==='auto'?(now>=Date.parse(opensAt+'+01:00')&&now<Date.parse(closesAt+'+01:00')?'open':'closed'):mode;
 return {...night,opensAt,closesAt,mode,status};
}
export function settings(body){
 if(!body.mode&&['open','closed','readonly'].includes(body.status)){
   return {mode:body.status,...(typeof body.rankingsVisible==='boolean'?{rankingsVisible:body.rankingsVisible}:{})};
 }
 const {mode,opensAt,closesAt,rankingsVisible}=body;
 const valid=s=>typeof s==='string'&&/^2027-02-(0[1-9]|1\d|2[0-8])T([01]\d|2[0-3]):[0-5]\d$/.test(s);
 if(!['auto','open','closed','readonly'].includes(mode)||!valid(opensAt)||!valid(closesAt)||opensAt>=closesAt||typeof rankingsVisible!=='boolean')return null;
 return {mode,opensAt,closesAt,rankingsVisible};
}

export async function attachPicture(input:HTMLInputElement,target:{imageUrl?:string}){
 const file=input.files?.[0];input.value='';
 if(!file)return;
 if(file.size>12000000||!['image/jpeg','image/webp','image/png'].includes(file.type)){
   alert('Scegli una foto JPG, PNG o WebP fino a 12 MB');return
 }
 try{
   const bitmap=await createImageBitmap(file);
   try{
     const canvas=document.createElement('canvas'),s=Math.min(bitmap.width,bitmap.height);
     canvas.width=canvas.height=260;
     const ctx=canvas.getContext('2d')!;
     ctx.fillStyle='white';ctx.fillRect(0,0,260,260);
     ctx.drawImage(bitmap,(bitmap.width-s)/2,(bitmap.height-s)/2,s,s,0,0,260,260);
     target.imageUrl=canvas.toDataURL('image/jpeg',.76)
   }finally{bitmap.close()}
 }catch{alert('Impossibile leggere la foto. Prova con un altro file.')}
}

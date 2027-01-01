import {env,pipeline} from '/speech/transformers.min.js';
env.allowLocalModels=false;
env.backends.onnx.wasm.wasmPaths=self.location.origin+'/speech/';
env.backends.onnx.wasm.numThreads=1;
self.onmessage=async({data})=>{
 try{
  const recognize=await pipeline('automatic-speech-recognition','Xenova/whisper-tiny',{device:'wasm',dtype:'q8'});
  self.postMessage({working:true});
  const result=await recognize(data,{language:'italian',task:'transcribe',max_new_tokens:180});
  self.postMessage({text:result.text.trim()});
 }catch{self.postMessage({error:true})}
};

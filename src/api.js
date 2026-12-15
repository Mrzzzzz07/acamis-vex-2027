import './validation.js';
export const validateJSON=globalThis.validateACAMISJSON;
export async function getJSON(file){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),10000);
 try{
  const response=await fetch(new URL('../data/'+file+'.json',import.meta.url),{cache:'no-store',signal:controller.signal});
  if(!response.ok)throw new Error('HTTP '+response.status);
  const data=validateJSON(file,await response.json());
  if(file==='live')data._cached=response.headers.get('X-ACAMIS-Cache')==='offline';
  return data;
 }catch(error){
  throw new Error(file+'.json: '+(error.name==='AbortError'?'Request timed out':error.message));
 }finally{
  clearTimeout(timer);
 }
}
export function readLocal(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
export function saveLocal(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}

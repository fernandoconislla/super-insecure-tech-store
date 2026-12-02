export async function api7ImportImage(sourceUrl:string,fetcher:typeof fetch=fetch){
 if(typeof sourceUrl!=='string'||sourceUrl.length>2048)return {status:422,error:'Invalid URL'};
 let parsed:URL;try{parsed=new URL(sourceUrl)}catch{return {status:422,error:'Invalid URL'}}
 if(!['http:','https:'].includes(parsed.protocol))return {status:422,error:'HTTP URLs only'};
 // Intentional SSRF. Keep redirections observable instead of following them.
 const response=await fetcher(sourceUrl,{signal:AbortSignal.timeout(2500),redirect:'manual'});
 const contentType=response.headers?.get('content-type')??'';
 const location=response.headers?.get('location');
 const redirected=response.status>=300&&response.status<400;
 const imageSaved=!redirected&&response.ok&&/^image\/(png|jpeg|webp|gif|svg\+xml)(?:\s*;|\s*$)/i.test(contentType);
 const preview=redirected
  ?location?'Redirect to '+location:'Redirect response (no Location header)'
  :imageSaved?'Image resource verified ('+contentType+')':(await response.text()).slice(0,4096);
 return {status:200,upstream_status:response.status,preview,image_saved:imageSaved};
}

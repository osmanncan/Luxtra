export type BuildStatus='checking'|'required'|'retry'|'allowed';

export function buildHeaders(build:string|null): Record<string,string> {
  return build && /^[1-9]\d{0,9}$/.test(build) && Number(build)<=2100000000
    ? {'x-luxtra-build':build} : {};
}

export async function checkBuild(build:string|null,signal:AbortSignal):Promise<BuildStatus>{
  const url=process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key=process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if(!url || !key || !buildHeaders(build)['x-luxtra-build'])return 'retry';
  try {
    const response=await fetch(url.replace(/\/$/,'')+'/rest/v1/rpc/minimum_android_build',{
      method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:'{}',signal,
    });
    if(!response.ok)return 'retry';
    const minimum=await response.json();
    if(!Number.isInteger(minimum)||minimum<0||minimum>2100000000)return 'retry';
    return Number(build)<minimum?'required':'allowed';
  }catch{return 'retry'}
}

export async function openPlay(open:(url:string)=>Promise<unknown>){
  const listing='details?id=com.luxtra.app';
  try{await open('market://'+listing)}
  catch{await open('https://play.google.com/store/apps/'+listing)}
}

export function badgeProgress<T extends {id:string}>(catalog:readonly T[],achievements:readonly string[],pro:boolean){
  const earned=new Set(achievements);
  if(pro)earned.add('pro_user');
  const unlocked=catalog.filter(b=>earned.has(b.id));
  const locked=catalog.filter(b=>!earned.has(b.id));
  return {unlocked,locked,ratio:catalog.length?unlocked.length/catalog.length:0};
}

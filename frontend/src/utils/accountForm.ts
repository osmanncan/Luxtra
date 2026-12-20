export type AccountMode='login'|'register'|'reset';
export type AccountValues={name:string;email:string;password:string;confirmation:string};
export type Field=keyof AccountValues;

export function accountErrors(mode:AccountMode,values:AccountValues){
  const {email,password,confirmation}=values;
  const errors:Partial<Record<Field,'required'|'email'|'length'|'match'>>={};
  if(mode!=='reset'){
    if(!email.trim())errors.email='required';
    else if(!/^[^\s@]+@[^\s@]+$/.test(email.trim()))errors.email='email';
  }
  if(!password)errors.password='required';
  else if(mode!=='login'&&password.length<8)errors.password='length';
  if(mode!=='login'){
    if(!confirmation)errors.confirmation='required';
    else if(password!==confirmation)errors.confirmation='match';
  }
  return errors;
}

export function requiresAgreement(mode:AccountMode,accepted:boolean){
  return mode==='register'&&!accepted;
}

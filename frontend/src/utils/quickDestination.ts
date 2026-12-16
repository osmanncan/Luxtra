import type {Action} from 'expo-quick-actions';

export function quickDestination(action?:Action):'/add-subscription'|'/add-responsibility'|null{
  const href=action?.params?.href;
  return href==='/add-subscription'||href==='/add-responsibility'?href:null;
}

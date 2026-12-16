import AsyncStorage from '@react-native-async-storage/async-storage';
import {Platform} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {AESEncryptionKey,AESSealedData,aesEncryptAsync,aesDecryptAsync} from 'expo-crypto';

// Supabase sessions can exceed the native keychain item size. Keep only the AES key there.
const keyId='luxtra.auth.v1';
const prefix='luxtra.enc.1.';
let pending:Promise<AESEncryptionKey>|undefined;
async function loadKey(){
 const saved=await SecureStore.getItemAsync(keyId);
 if(saved) return AESEncryptionKey.import(saved,'base64');
 const key=await AESEncryptionKey.generate();
 await SecureStore.setItemAsync(keyId,await key.encoded('base64'),{keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY});
 return key;
}
function key(){
 return pending ??= loadKey().catch(error=>{pending=undefined;throw error});
}
const nativeStorage={
 async setItem(name:string,value:string){
   const sealed=await aesEncryptAsync(new TextEncoder().encode(value),await key());
   await AsyncStorage.setItem(name,prefix+await sealed.combined('base64'));
 },
 async getItem(name:string){
   const value=await AsyncStorage.getItem(name);
   if(!value) return null;
   if(!value.startsWith(prefix)){
     await nativeStorage.setItem(name,value);
     return value;
   }
   const sealed=AESSealedData.fromCombined(value.slice(prefix.length));
   return new TextDecoder().decode(await aesDecryptAsync(sealed,await key()));
 },
 removeItem:(name:string)=>AsyncStorage.removeItem(name),
};
export const sessionStorage=Platform.OS==='web'?AsyncStorage:nativeStorage;

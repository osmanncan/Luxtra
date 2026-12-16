import {AdVisibility} from './AdVisibility';
import {useShallow} from 'zustand/react/shallow';
import {StatusPage} from './shared/StatusPage';
import { uiText } from '../store/uiText';
import * as LocalAuthentication from 'expo-local-authentication';
import { Lock, ScanFace } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
    Modal, AppState,
} from 'react-native';

import {useRouter} from 'expo-router';
import {NotificationService} from '../services/notificationService';
import { useStore } from '../store/useStore';

interface BiometricAuthProps {
    children: React.ReactNode;
}

export default function BiometricAuth({ children }: BiometricAuthProps) {
    const isBiometricEnabled=useStore(state=>state.isBiometricEnabled);
    const [phase,setPhase]=useState<'idle'|'checking'|'retry'>('idle');
    const router=useRouter();
    const {ownerId,tasks,subscriptions,recoveryMode}=useStore(useShallow(state=>({
    ownerId:state.ownerId,
    tasks:state.tasks,
    subscriptions:state.subscriptions,
    recoveryMode:state.recoveryMode,
  })));
    const [pending,setPending]=useState<Record<string,unknown>|null>(null);
    const [hidden,setHidden]=useState(AppState.currentState==='background');
    const wasBackground=useRef(AppState.currentState==='background');
    const revision=useRef(0);
    const [unlocked,setUnlocked]=useState<{owner:string|null}|null>(null);
    const isLocked=isBiometricEnabled && unlocked?.owner!==ownerId;
    const authenticating = useRef(false);
    useEffect(() => {
        setUnlocked(null);
        wasBackground.current=AppState.currentState==='background';
        setHidden(isBiometricEnabled && wasBackground.current);
        if(isBiometricEnabled && !wasBackground.current)void authenticate();
        return ()=>{revision.current++};
    }, [isBiometricEnabled,ownerId]);
    useEffect(() => {
        const subscription = AppState.addEventListener('change', nextAppState => {
            if(!isBiometricEnabled) return;
            setHidden(nextAppState!=='active');
            if(nextAppState==='background'){
              wasBackground.current=true;
              revision.current++;
              setUnlocked(null);
            }
            if(nextAppState==='active' && wasBackground.current){
              wasBackground.current=false;
              void authenticate();
            }
        });

        return () => {
            subscription.remove();
        };
    }, [isBiometricEnabled,ownerId]);


    const authenticate = async () => {
        if (authenticating.current) return;
        const request=revision.current;
        authenticating.current = true;
        setPhase('checking');
        try {
            const result = await LocalAuthentication.authenticateAsync({
                promptMessage: uiText("Unlock Luxtra", "Luxtra Kilidini Aç"),
                fallbackLabel: uiText("Enter Passcode", "Şifre Gir"),
                disableDeviceFallback: false,
                cancelLabel: uiText("Cancel", "İptal"),
            });

            if (result.success && request===revision.current && !wasBackground.current &&
                useStore.getState().ownerId===ownerId) {
                setUnlocked({owner:ownerId});
                setPhase('idle');
            } else setPhase('retry');
        } catch {
            setPhase('retry');
        } finally { authenticating.current = false; }
    };

    useEffect(()=>NotificationService.listen(setPending),[]);
    useEffect(()=>{
      if (!pending || isLocked || hidden || recoveryMode) return;
      if (!ownerId || pending.owner!==ownerId || typeof pending.id!=='string') {setPending(null);return;}
      if (pending.type==='subscription' && subscriptions.some(s=>s.id===pending.id))
        router.push({pathname:'/subscription/[id]',params:{id:pending.id}});
      else if (pending.type==='responsibility' && tasks.some(t=>t.id===pending.id && !t.isCompleted))
        router.push({pathname:'/add-responsibility',params:{id:pending.id}});
      else return;
      setPending(null);
    },[pending,isLocked,hidden,ownerId,recoveryMode,tasks,subscriptions]);
    return <><AdVisibility.Provider value={!isLocked&&!hidden}>{children}</AdVisibility.Provider><Modal visible={isBiometricEnabled && (isLocked || hidden)} animationType="none" onRequestClose={()=>{}}>
        <StatusPage glyph={Lock} title={uiText('Luxtra Locked','Luxtra Kilitli')}
          message={phase==='retry'?uiText('Try unlocking again.','Kilidi açmak için tekrar dene.'):uiText('Authenticate to continue.','Devam etmek için kimliğini doğrula.')}
          busy={phase==='checking'} button={{glyph:ScanFace,press:authenticate,
            label:phase==='checking'?uiText('Verifying…','Doğrulanıyor…'):uiText('Unlock','Kilidi Aç')}}/>
    </Modal></>;
}

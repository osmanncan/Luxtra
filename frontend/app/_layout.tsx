import {AndroidBuildGate} from '../src/components/shared/AndroidBuildGate';
import {watchDate} from '../src/hooks/useToday';
import {StartupPage} from '../src/components/shared/StatusPage';
import { exchangeAuthLink, verifySession } from '../src/utils/session';
import { translations } from '../src/store/translations';
import { uiText } from '../src/store/uiText';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';
import { LogBox, Alert, AppState } from 'react-native';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import * as QuickActions from 'expo-quick-actions';
import {quickDestination} from '../src/utils/quickDestination';
import {useThemeColors} from '../src/store/theme';
import {useReduceMotion} from '../src/hooks/useReduceMotion';

import { View } from 'react-native';
import AnimatedSplashScreen from '../src/components/AnimatedSplashScreen';
import BiometricAuth from '../src/components/BiometricAuth';
import { useStore } from '../src/store/useStore';

export {

  ErrorBoundary
} from 'expo-router';

export const unstable_settings = {

  initialRouteName: '(tabs)',
};
SplashScreen.preventAutoHideAsync();
LogBox.ignoreLogs([
  'SafeAreaView has been deprecated',
  'expo-notifications: Android Push notifications',
]);

export default function RootLayout() {
  return <AndroidBuildGate><SessionLayout /></AndroidBuildGate>;
}

function SessionLayout() {


  const user = useStore(s => s.user);
  const language = useStore(s => s.language);
  const storageFailed=useStore(s=>s.storageFailed);
  const hydrated = useStore(s => s.hasHydrated);
  const recoveryMode = useStore(s => s.recoveryMode);
  const segments = useSegments();
  const router = useRouter();
  const [isReady, setIsReady] = React.useState(false);
  const finishSplash = React.useCallback(()=>setSplashFinished(true),[]);
  const [splashFinished, setSplashFinished] = React.useState(false);

  const [verification, setVerification] = React.useState<'checking'|'retry'|'ready'>('checking');
  const [attempt, setAttempt] = React.useState(0);
  const [shortcut,setShortcut]=React.useState(()=>quickDestination(QuickActions.initial));
  useEffect(()=>{
    const sub=QuickActions.addListener(event=>setShortcut(quickDestination(event)));
    return ()=>sub?.remove();
  },[]);
  useEffect(()=>{
    if(!shortcut||!hydrated||storageFailed||!isReady||verification!=='ready')return;
    setShortcut(null);
    if(!user?.id||recoveryMode||useStore.getState().ownerId!==user.id)return;
    router.navigate(shortcut,{withAnchor:true});
  },[shortcut,hydrated,storageFailed,isReady,verification,user?.id,recoveryMode,router]);

  useEffect(() => {
    void QuickActions.setItems([
      {
        title: translations[language].spending.addSubscription,
        subtitle: translations[language].spending.yourSubscriptions,
        icon: 'compose',
        id: '0',
        params: { href: '/add-subscription' },
      },
      {
        title: translations[language].timeline.addResponsibility,
        subtitle: translations[language].timeline.responsibility,
        icon: 'task',
        id: '1',
        params: { href: '/add-responsibility' },
      },
    ]).catch(()=>console.warn('Quick actions unavailable'));
  }, [language]);
  useEffect(() => {
    if (!hydrated) return;
    let disposed = false;
    let unsubscribe = () => {};
    let authRevision = 0;
    import('../src/services/supabase').then(({ getSupabaseClient }) => {
      const client = getSupabaseClient();
      if (disposed) return;
      if (!client) { setVerification('retry'); return; }
      const { data } = client.auth.onAuthStateChange((event, session) => {
        const revision = ++authRevision;
        // Never await another auth operation from inside the auth callback.
        setTimeout(async () => {
          if (disposed || revision !== authRevision) return;
          if (!session || useStore.getState().signedOutLocally) {
            useStore.getState().acceptSession(null);
            setVerification('ready');
            return;
          }
          try {
            const result = await verifySession(client.auth, session);
            if (disposed || revision !== authRevision || useStore.getState().signedOutLocally) return;
            if (result.status !== 'verified') {
              if (result.status === 'expired') {
                await useStore.getState().logout();
                if (!disposed) setVerification('ready');
              } else setVerification('retry');
              return;
            }
            useStore.getState().acceptSession(result.user);
            if (event === 'PASSWORD_RECOVERY') useStore.setState({ recoveryMode: true });
            setVerification('ready');
          } catch {
            if (!disposed && revision === authRevision) setVerification('retry');
            return;
          }
          const sync = useStore.getState().syncData();
          try {
            const { PurchaseService } = await import('../src/services/purchaseService');
            await PurchaseService.initialize();
            if (disposed || revision !== authRevision || useStore.getState().ownerId !== session.user.id) return;
            await PurchaseService.identifyUser(session.user.id);
            if (disposed || revision !== authRevision || useStore.getState().ownerId !== session.user.id) return;
          } catch (error) { console.warn('Session callback failed'); }
          await sync;
          if (!disposed && revision === authRevision && useStore.getState().ownerId === session.user.id)
            await useStore.getState().refreshProStatus().catch(()=>{});
        }, 0);
      });
      unsubscribe = () => data.subscription.unsubscribe();
    });
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active' && useStore.getState().user) void useStore.getState().refreshProStatus();
    });
    return () => { disposed = true; unsubscribe(); listener.remove(); };
  }, [hydrated, attempt]);
  useEffect(() => {
    if (!hydrated) return;
    let disposed = false;
    let remove = () => {};
    import('expo-linking').then(Linking => {
      if (disposed) return;
      const handle = async ({ url }: { url: string }) => {
        try {
          const { requireSupabaseClient } = await import('../src/services/supabase');
          const result = await exchangeAuthLink(
            url, Linking.createURL('reset-password'), Linking.createURL('login'),
            code => requireSupabaseClient().auth.exchangeCodeForSession(code),
          );
          if (disposed || !result) return;
          useStore.getState().acceptSession(result.user);
          useStore.setState({ signedOutLocally: false, recoveryMode: result.recovery });
        } catch { Alert.alert('Luxtra', uiText('This link is invalid or expired.', 'Bağlantı geçersiz veya süresi dolmuş.')); }
      };
      const listener = Linking.addEventListener('url', event => void handle(event));
      remove = () => listener.remove();
      void Linking.getInitialURL().then(url => { if (url && !disposed) void handle({ url }); });
    });
    return () => { disposed = true; remove(); };
  }, [hydrated]);


  useEffect(() => {
    if (hydrated || storageFailed) void SplashScreen.hideAsync().then(() => setIsReady(true));
  }, [hydrated, storageFailed]);
  useEffect(() => {
    if (!isReady || !hydrated || verification !== 'ready') return;
    if (recoveryMode) { if (segments[0] !== 'reset-password') router.replace('/reset-password'); return; }
    if (segments[0] === 'reset-password') { router.replace(user ? '/' : '/login'); return; }
    const authRoute = ['login','register','onboarding','reset-password','policies'].includes(segments[0]);
    if (!user && !authRoute) router.replace('/onboarding');
    else if (user && ['login','register','onboarding'].includes(segments[0])) router.replace('/');
  }, [verification, isReady, hydrated, recoveryMode, user, segments]);
  useEffect(()=>{
    if (!user?.id || verification!=='ready') return;
    return watchDate(()=>{
      const store=useStore.getState();
      if(store.ownerId===user.id)store.recordLogin();
    });
  },[user?.id,verification]);
  if (!hydrated && !storageFailed) return null;
  if (storageFailed || verification !== 'ready') return <SafeAreaProvider>
    <StartupPage state={storageFailed?'storage':verification==='checking'?'checking':'retry'} retry={()=>{
      if(storageFailed){void useStore.persist.rehydrate();return;}
      setVerification('checking');setAttempt(n=>n+1);
    }}/>
  </SafeAreaProvider>;
  return <View style={{flex:1,direction:language==='ar'?'rtl':'ltr'}}><RootLayoutNav />{!splashFinished && <AnimatedSplashScreen onFinish={finishSplash} />}</View>;
}
function RootLayoutNav() {
 const colors=useThemeColors();
 const reduced=useReduceMotion();
 const navigationTheme=React.useMemo(()=>{
   const base=colors.statusBarStyle==='dark-content'?DefaultTheme:DarkTheme;
   return {...base,colors:{...base.colors,background:colors.base,card:colors.base,primary:colors.emerald}};
 },[colors]);
 return <SafeAreaProvider><ThemeProvider value={navigationTheme}><BiometricAuth>
  <Stack screenOptions={{headerShown:false,animation:reduced?'none':'default',contentStyle:{backgroundColor:colors.base}}}>
   <Stack.Screen name="(tabs)" />
   <Stack.Screen name="modal" options={{presentation:'modal'}} />
   <Stack.Screen name="login" /><Stack.Screen name="register" /><Stack.Screen name="onboarding" /><Stack.Screen name="reset-password" />
   <Stack.Screen name="subscription/[id]" />
   <Stack.Screen name="add-subscription" options={{presentation:'modal'}} />
   <Stack.Screen name="add-responsibility" options={{presentation:'modal'}} />
   <Stack.Screen name="edit-profile" options={{presentation:'modal'}} />
   <Stack.Screen name="ai-insights" options={{presentation:'modal'}} />
   <Stack.Screen name="manage-categories" options={{presentation:'modal'}} />
   <Stack.Screen name="achievements" options={{presentation:'modal'}} />
  </Stack>
 </BiometricAuth></ThemeProvider></SafeAreaProvider>;
}

import { Linking, Platform } from 'react-native';

import type {CustomerInfo,PurchasesPackage} from 'react-native-purchases';
let Purchases: typeof import('react-native-purchases').default | null = null;
let isNativeAvailable = false;
let configured = false;
let identifiedUserId: string | null = null;
let identityQueue: Promise<void> = Promise.resolve();
// A login or logout must wait until the Play operation for the previous account finishes.
function withAccount<T>(action: () => Promise<T>) {
 const result = identityQueue.then(action);
 identityQueue = result.then(()=>{},()=>{});
 return result;
}

try {
    const NativeModules = require('react-native').NativeModules;
    if (NativeModules.RNPurchases) {
        Purchases = require('react-native-purchases').default;
        isNativeAvailable = true;
    } else {
        console.log('[Luxtra] RevenueCat native module not detected — Play Store billing requires a real device build.');
    }
} catch (error) {
    console.log('[Luxtra] RevenueCat loading error:', error);
}
const REVENUE_CAT_API_KEY = Platform.select({
    android: process.env.EXPO_PUBLIC_REVENUE_CAT_API_KEY_ANDROID,
    ios: process.env.EXPO_PUBLIC_REVENUE_CAT_API_KEY_IOS,
    default: process.env.EXPO_PUBLIC_REVENUE_CAT_API_KEY_ANDROID,
});

export const PurchaseService = {
    logout: () => withAccount(async () => {
      try { if (configured && Purchases) await Purchases.logOut(); } finally { identifiedUserId = null; }
    }),
    manageSubscription: async () => {
      let info: CustomerInfo | null = null;
      try { if (configured && Purchases) info = await Purchases.getCustomerInfo(); } catch {}
      const url = info?.managementURL || (Platform.OS === 'ios' ? 'https://apps.apple.com/account/subscriptions' : 'https://play.google.com/store/account/subscriptions');
      await Linking.openURL(url);
    },

    initialize: async () => {
        if (configured && Purchases) return;
        try {
            if (isNativeAvailable && Purchases) {
                if (!REVENUE_CAT_API_KEY) {
                    console.warn('[Luxtra] RevenueCat API key missing; skipping Purchases.configure().');
                    return;
                }
                Purchases.configure({ apiKey: REVENUE_CAT_API_KEY });
                configured = true;
                console.log('[Luxtra] RevenueCat initialized successfully');
            } else {
                console.warn('[Luxtra] RevenueCat not available — running in Expo Go or web. In-app purchases require a production build.');
            }
        } catch (error) {
            console.warn('[Luxtra] RevenueCat Init Error');
        }
    },
    identifyUser: (userId: string) => withAccount(async () => {
        await PurchaseService.initialize();
        if (!configured || !Purchases || identifiedUserId === userId) return;
        identifiedUserId = null;
        await Purchases.logIn(userId);
        identifiedUserId = userId;
    }),
    getPackages: async (): Promise<PurchasesPackage[]> => {
        try {
            await PurchaseService.initialize();
            if (!configured) throw new Error('STORE_UNAVAILABLE');
            if (!isNativeAvailable || !Purchases) {
                console.warn('[Luxtra] Cannot fetch packages — RevenueCat native module not available.');
                return [];
            }

            const offerings = await Purchases.getOfferings();
            if (offerings.current?.availablePackages?.length) {
                return offerings.current.availablePackages;
            }

            console.warn('[Luxtra] No offerings configured in RevenueCat dashboard.');
            return [];
        } catch (e) {
            throw e;
        }
    },
    purchasePackage: async (pkg: PurchasesPackage | undefined, ownerId?: string | null): Promise<{ success: boolean; error?: string }> => withAccount(async () => {
        if (!isNativeAvailable || !Purchases) {
            return {
                success: false,
                error: 'IN_APP_PURCHASES_NOT_AVAILABLE',
            };
        }

        if (!configured || !ownerId || identifiedUserId !== ownerId) return { success: false, error: 'PURCHASE_ACCOUNT_NOT_READY' };
        if (!pkg) {
            return {
                success: false,
                error: 'NO_PACKAGE_SELECTED',
            };
        }

        try {
            const { customerInfo } = await Purchases.purchasePackage(pkg);
            const hasPro = customerInfo.entitlements.active['Luxtra Pro'] !== undefined;

            if (hasPro) {
                console.log('[Luxtra] ✅ Purchase successful! Pro entitlement active.');
                return { success: true };
            } else {
                console.warn('[Luxtra] Purchase went through but pro entitlement not found.');
                return {
                    success: false,
                    error: 'ENTITLEMENT_NOT_FOUND',
                };
            }
        } catch (e) {
            if (e && typeof e==='object' && 'userCancelled' in e && e.userCancelled) {
                console.log('[Luxtra] User cancelled the purchase.');
                return {
                    success: false,
                    error: 'USER_CANCELLED',
                };
            }

            console.error('[Luxtra] Purchase error');
            return {
                success: false,
                error: e instanceof Error ? e.message : 'PURCHASE_ERROR',
            };
        }
    }),
    checkProStatus: async (ownerId?: string | null): Promise<boolean | null> => withAccount(async () => {
        if (!configured || !ownerId || identifiedUserId !== ownerId) return null;
        try {
            if (!isNativeAvailable || !Purchases) {
                return false;
            }

            const customerInfo = await Purchases.getCustomerInfo();
            return customerInfo.entitlements.active['Luxtra Pro'] !== undefined;
        } catch (e) {
            console.error('[Luxtra] Error checking pro status');
            return null;
        }
    }),
    restorePurchases: async (ownerId?: string | null): Promise<boolean> => withAccount(async () => {
        if (!configured || !ownerId || identifiedUserId !== ownerId) throw new Error('PURCHASE_ACCOUNT_NOT_READY');
        if (!isNativeAvailable || !Purchases) {
            return false;
        }

        try {
            const customerInfo = await Purchases.restorePurchases();
            return customerInfo.entitlements.active['Luxtra Pro'] !== undefined;
        } catch (e) {
            console.error('[Luxtra] Error restoring purchases');
            throw e;
        }
    }),
    isAvailable: (): boolean => {
        return isNativeAvailable && Purchases !== null;
    },
};


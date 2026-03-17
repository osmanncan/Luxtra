import Constants from 'expo-constants';
import React, { useState } from 'react';
import { Platform, View } from 'react-native';
import { useStore } from '../store/useStore';

const isExpoGo = Constants.executionEnvironment === 'storeClient';

type GoogleMobileAdsModule = typeof import('react-native-google-mobile-ads');
let googleMobileAdsModule: GoogleMobileAdsModule | null | undefined;

const getGoogleMobileAdsModule = (): GoogleMobileAdsModule | null => {
    if (isExpoGo) return null;

    if (googleMobileAdsModule === undefined) {
        googleMobileAdsModule = require('react-native-google-mobile-ads') as GoogleMobileAdsModule;
    }

    return googleMobileAdsModule;
};

export function AdBanner() {
    const isPro = useStore((state) => state.user?.isPro);
    const [error, setError] = useState(false);

    const gmaModule = getGoogleMobileAdsModule();
    if (!gmaModule || isPro || error) return null;

    const { BannerAd, BannerAdSize, TestIds } = gmaModule;

    // Test ID'leri. Play Store'a atarken bunlar senin gerçek AdMob kodlarınla değişecek.
    const adUnitId = __DEV__
        ? TestIds.BANNER
        : Platform.OS === 'ios'
            ? 'ca-app-pub-3940256099942544/2934735716' // Geçici iOS ID (Şimdilik iOS vermedin)
            : 'ca-app-pub-9012359046048383/3137109540'; // Senin AdMob Banner Reklam (Unit) ID'in (Android)

    return (
        <View className="items-center justify-center my-4 overflow-hidden rounded-xl bg-transparent">
            <BannerAd
                unitId={adUnitId}
                size={BannerAdSize.BANNER} // Küçük reklam (320x50)
                requestOptions={{
                    requestNonPersonalizedAdsOnly: true,
                }}
                onAdFailedToLoad={(err) => {
                    console.warn('Reklam yüklenemedi:', err);
                    setError(true);
                }}
            />
        </View>
    );
}

import React, { useState } from 'react';
import { Platform, View } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';
import { useStore } from '../store/useStore';

export function AdBanner() {
    const isPro = useStore((state) => state.user?.isPro);
    const [error, setError] = useState(false);

    // Eğer kullanıcı pro üye ise veya reklam yüklenirken hata çıkarsa reklamı hiç gösterme
    if (isPro || error) return null;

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

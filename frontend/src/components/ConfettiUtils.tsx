import Constants from 'expo-constants';
import React, { forwardRef } from 'react';
import { View } from 'react-native';

const isExpoGo = Constants.executionEnvironment === 'storeClient';

type ConfettiCannonModule = typeof import('react-native-confetti-cannon');
let confettiCannonModule: ConfettiCannonModule | null | undefined;

const getConfettiCannonModule = (): ConfettiCannonModule | null => {
    if (isExpoGo) return null;

    if (confettiCannonModule === undefined) {
        confettiCannonModule = require('react-native-confetti-cannon') as ConfettiCannonModule;
    }

    return confettiCannonModule;
};

export const SafeConfettiCannon = forwardRef<any, any>((props: any, ref: any) => {
    const module = getConfettiCannonModule();
    
    if (!module) {
        // In Expo Go, return empty View as placeholder
        return <View {...props} />;
    }

    const ConfettiCannon = module.default || module;
    return <ConfettiCannon ref={ref} {...props} />;
});

SafeConfettiCannon.displayName = 'SafeConfettiCannon';

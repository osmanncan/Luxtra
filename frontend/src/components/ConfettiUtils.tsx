import {useReduceMotion} from '../hooks/useReduceMotion';
import Constants from 'expo-constants';
import { forwardRef } from 'react';
import type Explosion from 'react-native-confetti-cannon';
import type {ComponentProps} from 'react';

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

export const SafeConfettiCannon = forwardRef<Explosion, ComponentProps<typeof Explosion>>((props, ref) => {
    const reduced=useReduceMotion();
    if(reduced)return null;
    const module = getConfettiCannonModule();
    
    if (!module) return null;

    const ConfettiCannon = module.default || module;
    return <ConfettiCannon ref={ref} {...props} />;
});

SafeConfettiCannon.displayName = 'SafeConfettiCannon';

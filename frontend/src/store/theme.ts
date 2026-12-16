import {AccessibilityInfo,Platform} from 'react-native';
import {useMemo} from 'react';
import {accessibilityPreference} from '../hooks/accessibilityPreference';
import { useStore } from './useStore';

export interface ThemeColors {
    base: string;
    card: string;
    cardBorder: string;
    offWhite: string;
    pureWhite: string;
    muted: string;
    subtle: string;
    dim: string;
    emerald: string;
    amber: string;
    red: string;
    blue: string;
    purple: string;
    deepSlate: string;
    gunmetal: string;
    burgundy: string;
    borderOnDark: string;
    borderOnLight: string;
    mutedTextOnDark: string;
    mutedTextOnLight: string;
    statusBarStyle: 'dark-content' | 'light-content';
    tabBarBg: string;
    tabBarBorder: string;
    inputBg: string;
    sectionBg: string;
}
const lightColors: ThemeColors = {
    base: '#F6F8F7',
    card: '#FFFFFF',
    cardBorder: '#DFE7E3',
    offWhite: '#111815',
    pureWhite: '#FFFFFF',
    muted: '#52665C',
    subtle: '#5F6F67',
    dim: '#57695F',
    emerald: '#047857',
    amber: '#A34C05',
    red: '#B51E31',
    blue: '#145DB8',
    purple: '#843DB0',
    deepSlate: '#F6F8F7',
    gunmetal: '#FFFFFF',
    burgundy: '#FF2D55',
    borderOnDark: '#DFE7E3',
    borderOnLight: '#DFE7E3',
    mutedTextOnDark: '#52665C',
    mutedTextOnLight: '#5F6F67',
    statusBarStyle: 'dark-content',
    tabBarBg: '#FFFFFF',
    tabBarBorder: '#DFE7E3',
    inputBg: '#EAF0ED',
    sectionBg: '#F6F8F7',
};
const darkColorsElectric: ThemeColors = {
    base: '#0B0F0E',
    card: '#141A18',
    cardBorder: '#29332F',
    offWhite: '#F5F7F6',
    pureWhite: '#FFFFFF',
    muted: '#AFBFB7',
    subtle: '#9CAFA6',
    dim: '#9AAFA5',
    emerald: '#34D399',
    amber: '#FBBF24',
    red: '#FF8393',
    blue: '#68B4FF',
    purple: '#D48AFF',
    deepSlate: '#0B0F0E',
    gunmetal: '#141A18',
    burgundy: '#FF375F',
    borderOnDark: '#29332F',
    borderOnLight: '#E5E7EB',
    mutedTextOnDark: '#AFBFB7',
    mutedTextOnLight: '#9CAFA6',
    statusBarStyle: 'light-content',
    tabBarBg: '#101613',
    tabBarBorder: '#29332F',
    inputBg: '#1B2420',
    sectionBg: '#111815',
};

const darkColorsOcean: ThemeColors = {
    ...darkColorsElectric,
    base: '#0A192F',
    card: '#112240',
    cardBorder: '#233554',
    emerald: '#64FFDA',
    sectionBg: '#0A192F',
    tabBarBg: '#0A192F',
};

const darkColorsBurgundy: ThemeColors = {
    ...darkColorsElectric,
    base: '#2C0B1B',
    card: '#3D0E25',
    cardBorder: '#5E1B3A',
    emerald: '#E8B4CA',
    sectionBg: '#2C0B1B',
    tabBarBg: '#2C0B1B',
};

const darkColorsForest: ThemeColors = {
    ...darkColorsElectric,
    base: '#0B2015',
    card: '#123020',
    cardBorder: '#1A422D',
    emerald: '#A8FF50',
    sectionBg: '#0B2015',
    tabBarBg: '#0B2015',
};

const lightColorsSunrise: ThemeColors = {
    ...lightColors,
    base: '#FFF3E0',
    card: '#FFFFFF',
    cardBorder: '#FFE0B2',
    emerald: '#B53710',
    sectionBg: '#FFF3E0',
    tabBarBg: '#FFF3E0',
};

const darkColorsCosmos: ThemeColors = {
    ...darkColorsElectric,
    base: '#0F041A',
    card: '#1B0830',
    cardBorder: '#2E1054',
    emerald: '#E0B0FF',
    sectionBg: '#0F041A',
    tabBarBg: '#0F041A',
};

const darkColors: ThemeColors = darkColorsElectric;

function useBaseColors(): ThemeColors {
    const theme = useStore((s) => s.theme);
    switch (theme) {
        case 'ocean': return darkColorsOcean;
        case 'burgundy': return darkColorsBurgundy;
        case 'forest': return darkColorsForest;
        case 'sunrise': return lightColorsSunrise;
        case 'cosmos': return darkColorsCosmos;
        case 'dark': return darkColors;
        default: return lightColors;
    }
}

const useContrast = Platform.OS==='ios'
    ? accessibilityPreference('darkerSystemColorsChanged',()=>AccessibilityInfo.isDarkerSystemColorsEnabled())
    : accessibilityPreference('highTextContrastChanged',()=>Platform.OS==='android' ? AccessibilityInfo.isHighTextContrastEnabled() : Promise.resolve(false));

export function useThemeColors(): ThemeColors {
    const colors = useBaseColors();
    const contrast = useContrast();
    return useMemo(()=>{
        if (!contrast) return colors;
        const light = colors.statusBarStyle === 'dark-content';
        const text = light ? '#333333' : '#E4E4E7';
        return {...colors, muted:text, subtle:text, dim:text, emerald:light ? '#006344' : colors.emerald};
    },[colors,contrast]);
}

export { darkColors, lightColors };

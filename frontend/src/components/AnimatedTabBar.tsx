import {useReduceMotion} from '../hooks/useReduceMotion';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Calendar, CreditCard, LayoutDashboard, Settings } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
    useWindowDimensions,
    Animated,
    Platform, Keyboard,
    StyleSheet,
    TouchableOpacity,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeColors } from '../../src/store/theme';

const TAB_ICONS: Record<string, typeof LayoutDashboard> = {
    index: LayoutDashboard,
    timeline: Calendar,
    spending: CreditCard,
    settings: Settings,
};

function AnimatedTabItem({
    route,
    isFocused,
    label,
    onPress,
    onLongPress,
    colors,
}: {
    route: string;
    isFocused: boolean;
    label: string;
    onPress: () => void;
    onLongPress: () => void;
    colors: ReturnType<typeof useThemeColors>;
}) {
    const reduced=useReduceMotion();
    const focus = useRef(new Animated.Value(isFocused?1:0)).current;
    useEffect(()=>{
        if(reduced){focus.setValue(isFocused?1:0);return;}
        const motion=Animated.timing(focus,{toValue:isFocused?1:0,duration:160,useNativeDriver:true});
        motion.start();
        return ()=>motion.stop();
    },[focus,isFocused,reduced]);

    const Icon = TAB_ICONS[route];
    const iconColor = isFocused ? colors.emerald : colors.dim;

    return (
        <TouchableOpacity
            accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{selected:isFocused}}
            onPress={onPress}
            onLongPress={onLongPress}
            style={s.tabItem}
            activeOpacity={0.7}
        >
            <View style={s.tabContent}>
                <Animated.View
                    style={[
                        s.tabBg,
                        {
                            backgroundColor: colors.emerald + '15',
                            opacity: focus,
                        },
                    ]}
                />

                {Icon && (
                    <Icon size={22} color={iconColor} strokeWidth={isFocused ? 2.5 : 1.8} />
                )}

                <Animated.View style={[s.activeDot,{backgroundColor:colors.emerald,opacity:focus}]}/>
                <Animated.Text style={[s.tabLabel,{color:iconColor}]} adjustsFontSizeToFit numberOfLines={2}>
                    {label}
                </Animated.Text>
            </View>
        </TouchableOpacity>
    );
}

export default function AnimatedTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
    const colors = useThemeColors();
    const insets = useSafeAreaInsets();
    const bottomPad = Math.max(insets.bottom, Platform.OS === 'android' ? 8 : 0);
    const { fontScale } = useWindowDimensions();
    const [typing,setTyping]=useState(false);
    useEffect(()=>{
        if(Platform.OS!=='android')return;
        const show=Keyboard.addListener('keyboardDidShow',()=>setTyping(true));
        const hide=Keyboard.addListener('keyboardDidHide',()=>setTyping(false));
        return ()=>{show.remove();hide.remove()};
    },[]);
    if(typing)return null;
    const barHeight=68+bottomPad+Math.max(0,fontScale-1)*32;

    return (
        <View style={[
            s.container,
            {
                backgroundColor: colors.tabBarBg,
                borderTopColor: colors.tabBarBorder,
                minHeight: barHeight,
                paddingBottom: bottomPad,
            }
        ]}>
            {state.routes.map((route, index) => {
                const { options } = descriptors[route.key];
                const label = (options.tabBarLabel !== undefined
                    ? options.tabBarLabel
                    : options.title !== undefined
                        ? options.title
                        : route.name) as string;

                const isFocused = state.index === index;

                const onPress = () => {
                    const event = emitter.emit({
                        type: 'tabPress',
                        target: route.key,
                        canPreventDefault: true,
                    });

                    if (!isFocused && !event.defaultPrevented) {
                        navigateToTab(route.key);
                    }
                };

                const onLongPress = () => {
                    emitter.emit({
                        type: 'tabLongPress',
                        target: route.key,
                    });
                };

                return (
                    <AnimatedTabItem
                        key={route.key}
                        route={route.name}
                        isFocused={isFocused}
                        label={label}
                        onPress={onPress}
                        onLongPress={onLongPress}
                        colors={colors}
                    />
                );
            })}
        </View>
    );
}

const s = StyleSheet.create({
    container: {
        flexDirection: 'row',
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        borderTopWidth: 1,
        paddingTop: 8,
    },
    tabItem: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tabContent: {
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative', width:'100%',
    },
    tabBg: {
        position: 'absolute',
        width: 48,
        height: 32,
        borderRadius: 14,
        top: -5,
    },
    activeDot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        marginTop: 3,
        marginBottom: 1,
    },
    tabLabel: {
        fontSize: 10,
        fontWeight: '600',
        textAlign: 'center', paddingHorizontal: 2,
    },
});

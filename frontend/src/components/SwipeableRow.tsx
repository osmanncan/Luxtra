import {uiText} from '../store/uiText';
import {useReduceMotion} from '../hooks/useReduceMotion';
import { Trash2 } from 'lucide-react-native';
import React, { useRef } from 'react';
import {
    Animated,
    PanResponder,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

const DeleteAction = React.createContext<(() => void) | null>(null);
export function useDeleteAction() {
    const remove = React.useContext(DeleteAction);
    if (!remove) return {};
    return {
        accessibilityActions: [{name:'delete', label:uiText('Delete','Sil')}],
        onAccessibilityAction: ({nativeEvent}: {nativeEvent:{actionName:string}}) => {
            if (nativeEvent.actionName === 'delete') remove();
        },
    };
}

interface SwipeableRowProps {
    children: React.ReactNode;
    label:string;
    onDelete: () => void;
    deleteColor?: string;
    backgroundColor?: string;
}

export default function SwipeableRow({
    children,label,
    onDelete,
    deleteColor = '#EF4444',
    backgroundColor = 'transparent'
}: SwipeableRowProps) {
    const reduced=useRef(false);
    reduced.current=useReduceMotion();
    const translateX = useRef(new Animated.Value(0)).current;
    const isSwipedOpen = useRef(false);

    const closeRow = () => {
        if(reduced.current){translateX.setValue(0);isSwipedOpen.current=false;return;}
        Animated.spring(translateX, {
            toValue: 0,
            tension: 60,
            friction: 10,
            useNativeDriver: true,
        }).start();
        isSwipedOpen.current = false;
    };

    const panResponder = useRef(
        PanResponder.create({
            onMoveShouldSetPanResponder: (_, gesture) => {
                return Math.abs(gesture.dx) > 8 && Math.abs(gesture.dy) < 15;
            },
            onPanResponderGrant: () => {
                
            },
            onPanResponderMove: (_, gesture) => {
                if (gesture.dx < 0) {
                    translateX.setValue(Math.max(gesture.dx, -90));
                } else if (isSwipedOpen.current) {
                    translateX.setValue(Math.min(-90 + gesture.dx, 0));
                }
            },
            onPanResponderRelease: (_, gesture) => {
                if (gesture.dx < -40) {
                    if(reduced.current){translateX.setValue(-80);isSwipedOpen.current=true;return;}
                    Animated.spring(translateX, {
                        toValue: -80,
                        tension: 60,
                        friction: 10,
                        useNativeDriver: true,
                    }).start();
                    isSwipedOpen.current = true;
                } else {
                    closeRow();
                }
            },
        })
    ).current;

    const handleDelete = () => {
        closeRow();
        onDelete();
    };

    return (
        <View style={s.container}>
            {}
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[s.deleteAction, { backgroundColor: deleteColor + '18' }]}>
                <TouchableOpacity accessibilityRole="button"
                    style={[s.deleteBtn, { backgroundColor: deleteColor }]}
                    accessibilityLabel={uiText("Delete","Sil")+' · '+label}
                    onPress={handleDelete}
                    activeOpacity={0.8}
                >
                    <Trash2 size={18} color="#FFF" />
                    <Text style={s.deleteLabel}>{uiText('Delete','Sil')}</Text>
                </TouchableOpacity>
            </View>

            {}
            <Animated.View
                style={[s.foreground, { transform: [{ translateX }], backgroundColor }]}
                {...panResponder.panHandlers}
            >
                {}
                <DeleteAction.Provider value={handleDelete}>{children}</DeleteAction.Provider>
            </Animated.View>
        </View>
    );
}

const s = StyleSheet.create({
    container: {
        position: 'relative',
        overflow: 'hidden',
        marginBottom: 8,
        borderRadius: 14,
    },
    deleteAction: {
        position: 'absolute',
        right: 0,
        top: 0,
        bottom: 0,
        width: 84,
        justifyContent: 'center',
        alignItems: 'center',
        borderTopRightRadius: 14,
        borderBottomRightRadius: 14,
    },
    deleteBtn: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 4,
    },
    deleteLabel: {
        color: '#FFF',
        fontSize: 11,
        fontWeight: '700',
    },
    foreground: {
        backgroundColor: 'transparent',
        zIndex: 1,
    },
});


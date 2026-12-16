import React from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

interface FormFieldProps extends TextInputProps {
    label: string;
    error?: string;
    icon?: React.ReactNode;
    suffix?: string;
    colors: {
        red:string; muted:string; emerald:string; subtle: string;
        card: string;
        cardBorder: string;
        offWhite: string;
        dim: string;
    };
}

export const FormField = ({ label, icon, suffix, colors, style, error, ...props }: FormFieldProps) => {
    const [focused,focus]=React.useState(false);
    const [visited,visit]=React.useState(false);
    const message=(visited||props.value)?error:undefined;
    return (
        <View style={s.container}>
            <Text style={[s.label, { color: colors.muted }]}>{label}</Text>
            <View style={[s.inputWrap, { backgroundColor: colors.card, borderColor: message?colors.red:focused?colors.emerald:colors.cardBorder }]}>
                {icon}
                <TextInput accessibilityLabel={label}
                    style={[s.input, { color: colors.offWhite }, style]}
                    placeholderTextColor={colors.dim}
                    {...props}
                    onFocus={e=>{focus(true);props.onFocus?.(e)}}
                    onBlur={e=>{focus(false);visit(true);props.onBlur?.(e)}}
                />
                {suffix && <Text style={[s.suffix, { color: colors.muted }]}>{suffix}</Text>}
            </View>
            {!!message&&<Text accessibilityLiveRegion="polite" style={{color:colors.red,marginTop:6,fontSize:13}}>{message}</Text>}
        </View>
    );
};

const s = StyleSheet.create({
    container: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '700',
        letterSpacing: 0,
        marginBottom: 8,
        marginLeft: 4,
    },
    inputWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 14,
        paddingHorizontal: 18,
        minHeight:54, gap:8, paddingVertical: 7,
    },
    input: {
        fontSize: 16,
        fontWeight: '500',
        flex: 1,
    },
    suffix: {
        fontSize: 13,
        fontWeight: '500',
        marginLeft: 8,
    },
});


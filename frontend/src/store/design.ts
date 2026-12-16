import type {TextStyle,ViewStyle} from 'react-native';
import type {ThemeColors} from './theme';

export const space = {xs:4, sm:8, md:12, lg:16, page:20, section:24};
export const radius = {control:14, panel:20, feature:26};
export const icon = {size:20,strokeWidth:1.8};
export const type = {
  numeric:{fontVariant:['tabular-nums']},
  title:{fontSize:25,fontWeight:'700',letterSpacing:-0.65},
  amount:{fontSize:39,fontWeight:'700',letterSpacing:-1.1,fontVariant:['tabular-nums']},
  heading:{fontSize:18,fontWeight:'700',letterSpacing:-0.35},
  value:{fontSize:16,fontWeight:'600',fontVariant:['tabular-nums']},
  body:{fontSize:15,fontWeight:'500'},
  button:{fontSize:14,fontWeight:'600'},
  small:{fontSize:13,fontWeight:'500'},
} satisfies Record<string,TextStyle>;

export function panel(c:ThemeColors):ViewStyle {
  return {borderRadius:radius.panel,padding:space.lg,borderWidth:1,borderColor:c.cardBorder,backgroundColor:c.card};
}
export function action(c:ThemeColors,kind:'primary'|'secondary'|'danger') {
  const primary=kind==='primary';
  const ink=primary ? (c.statusBarStyle==='light-content'?'#071B14':'#FFFFFF') :
    kind==='danger'?c.red:c.offWhite;
  const surface:ViewStyle={
    minHeight:48,borderRadius:radius.control,justifyContent:'center',alignItems:'center',
    flexDirection:'row',gap:space.sm,padding:space.md,borderWidth:1,
    backgroundColor:primary?c.emerald:kind==='danger'?c.red+'0D':c.card,
    borderColor:primary?c.emerald:kind==='danger'?c.red+'40':c.cardBorder,
  };
  return {ink,surface};
}

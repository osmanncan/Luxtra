import {AccessibilityInfo} from 'react-native';
import {useReducedMotion} from 'react-native-reanimated';
import {accessibilityPreference} from './accessibilityPreference';

const useMotionPreference=accessibilityPreference('reduceMotionChanged',()=>AccessibilityInfo.isReduceMotionEnabled());
export function useReduceMotion(){
  const initial=useReducedMotion();
  return useMotionPreference() ?? initial;
}

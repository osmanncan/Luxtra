import { useStore } from './useStore';
import { translateUi } from './translations/translateUi';
export function uiText(english: string, turkish?: string, values: unknown[] = []): string {
 return translateUi(useStore.getState().language, english, turkish, values);
}

import {splitGraphemes} from 'unicode-segmenter/grapheme';
import type {CategoryConfig} from '../store/useStore';

export function lastSymbol(value:string) {
  let symbol='';
  for (const part of splitGraphemes(value.trim())) symbol=part;
  return symbol;
}

export function readCategories(value:unknown): Record<string,CategoryConfig> {
  if (!value || typeof value!=='object' || Array.isArray(value)) throw new Error('INVALID_CATEGORIES');
  const entries: [string,CategoryConfig][]=[];
  for (const [name,entry] of Object.entries(value)) {
    if (!entry || typeof entry.emoji!=='string' || !entry.emoji.trim() ||
      !Array.isArray(entry.colors) || entry.colors.length!==2 ||
      !entry.colors.every((c:unknown)=>typeof c==='string' && /^#[a-f0-9]{6}$/i.test(c))) throw new Error('INVALID_CATEGORIES');
    entries.push([name,{emoji:entry.emoji,colors:[entry.colors[0],entry.colors[1]]}]);
  }
  return Object.fromEntries(entries);
}

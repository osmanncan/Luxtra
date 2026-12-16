import type {User} from '@supabase/supabase-js';
import {readCategories} from '../utils/categories';
import type {CategoryConfig} from './useStore';

export const backupKey = 'luxtra-storage-before-v2';
const retention = 30 * 86400000;

function record(value:unknown): Record<string,unknown> {
  return value && typeof value==='object' && !Array.isArray(value)
    ? value as Record<string,unknown> : {};
}
function text(value:unknown) {
  return typeof value==='string' ? value.trim() : '';
}
function count(value:unknown) {
  return typeof value==='number' && Number.isSafeInteger(value) && value>0 ? value : 0;
}

// Keep only settings that cannot be fetched from the server. Never replay cached
// rows, session information, purchase state or AI usage from an old installation.
export function stagePreferences(raw:unknown, currencies:Record<string,unknown>, now=Date.now()) {
  const old=record(raw);
  const user=record(old.user);
  const id=text(old.ownerId) || text(user.id);
  const email=text(user.email).toLowerCase();
  if ((!id && !email.includes('@')) || (old.ownerId && user.id && old.ownerId!==user.id)) return null;
  const currency=text(old.currency);
  const supported=Object.prototype.hasOwnProperty.call(currencies,currency);
  const monthlyBudget=supported && typeof old.monthlyBudget==='number' &&
    Number.isFinite(old.monthlyBudget) && old.monthlyBudget>0 ? old.monthlyBudget : 0;
  const achievements=Array.isArray(old.achievements)
    ? old.achievements.filter((v):v is string=>typeof v==='string' && /^[a-z0-9_-]{1,64}$/i.test(v)) : [];
  const categories:Record<string,CategoryConfig>={};
  for(const [name,value] of Object.entries(record(old.customCategories))) {
    if (!name.trim() || name.length>128 || name in Object.prototype) continue;
    try {
      const category=readCategories({[name]:value})[name];
      if (category.emoji.length<=128) categories[name]=category;
    } catch { /* Ignore a corrupt entry without losing valid categories. */ }
  }
  const day=text(old.lastLoginDate);
  const date=new Date(day);
  const lastLoginDate=Number.isFinite(date.getTime()) && date.toISOString().slice(0,10)===day ? day : null;
  return {id,email:id?'':email,expires:now+retention,monthlyBudget,currency:supported?currency:'TRY',
    achievements,customCategories:categories,streakCount:count(old.streakCount),
    longestStreak:count(old.longestStreak),lastLoginDate};
}
export type PendingPreferences = ReturnType<typeof stagePreferences>;

export function belongsTo(pending:PendingPreferences,user:Pick<User,'id'|'email'|'email_confirmed_at'>) {
  if (!pending || pending.expires<=Date.now()) return false;
  if (pending.id) return pending.id===user.id;
  return !!user.email_confirmed_at && !!pending.email && pending.email===user.email?.trim().toLowerCase();
}

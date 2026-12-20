import Constants from 'expo-constants';
import {nativeBuildVersion} from 'expo-application';
import {buildHeaders} from '../utils/androidBuild';
import {sessionStorage} from './sessionStorage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

let cachedClient: SupabaseClient | null = null;
let cachedInitError: unknown | null = null;

export function getSupabaseClient(): SupabaseClient | null {
    if (cachedClient) return cachedClient;
    if (cachedInitError) return null;

    const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
        cachedInitError = new Error('SUPABASE_NOT_CONFIGURED');
        console.warn(
            '[Luxtra] Supabase is not configured (missing EXPO_PUBLIC_SUPABASE_URL/EXPO_PUBLIC_SUPABASE_ANON_KEY).'
        );
        return null;
    }

    try {
        cachedClient = createClient(supabaseUrl, supabaseAnonKey, {
            global: { headers: buildHeaders(Constants.executionEnvironment==='storeClient'?null:nativeBuildVersion) },
            auth: {
                storage: sessionStorage,
                flowType: 'pkce',
                autoRefreshToken: true,
                persistSession: true,
                detectSessionInUrl: false,
            },
        });
        return cachedClient;
    } catch (error) {
        cachedInitError = error;
        console.error('[Luxtra] Supabase client initialization failed');
        return null;
    }
}

export function requireSupabaseClient(): SupabaseClient {
    const client = getSupabaseClient();
    if (!client) {
        throw cachedInitError ?? new Error('SUPABASE_NOT_CONFIGURED');
    }
    return client;
}


export const FREE_LIMITS = {
    maxSubscriptions: 10,
    maxResponsibilities: 10,
    monthlyQuestions: 3,
};

export const PRO_FEATURES = {
    unlimitedTracking: 'unlimited_tracking',
    aiInsights: 'ai_insights',
    budgetTracking: 'budget_tracking',
    recurringTasks: 'recurring_tasks',
    customCategories: 'custom_categories',
    biometricLock: 'biometric_lock',
    advancedFiltering: 'advanced_filtering',
} as const;

export type ProFeature = typeof PRO_FEATURES[keyof typeof PRO_FEATURES];

export function isFeatureLocked(feature: ProFeature, isPro: boolean): boolean {
    if (isPro) return false;
    
    if (feature === 'ai_insights' || feature === 'biometric_lock' || feature === 'budget_tracking' || feature === 'custom_categories') return false;
    return true;
}

export function canAddSubscription(currentCount: number, isPro: boolean): boolean {
    if (isPro) return true;
    return currentCount < FREE_LIMITS.maxSubscriptions;
}

export function canAddResponsibility(currentCount: number, isPro: boolean): boolean {
    if (isPro) return true;
    return currentCount < FREE_LIMITS.maxResponsibilities;
}

export function getRemainingSlots(type: 'subscription' | 'responsibility', currentCount: number, isPro: boolean) {
    if (isPro) return Infinity;
    const max = type === 'subscription' ? FREE_LIMITS.maxSubscriptions : FREE_LIMITS.maxResponsibilities;
    return Math.max(0, max - currentCount);
}
export const FEATURE_COMPARISON = {
    en: {
        free: {
            title: 'Free',
            features: [
                { text: `Up to ${FREE_LIMITS.maxSubscriptions} subscriptions`, included: true },
                { text: `Up to ${FREE_LIMITS.maxResponsibilities} responsibilities`, included: true },
                { text: 'Reminders', included: true },
                { text: 'AI Insights (3/month)', included: true },
                { text: 'Activity history', included: true },
                { text: 'Export Data (CSV/PDF)', included: false },
                { text: 'Advanced Filtering', included: false },
                { text: 'Recurring tasks', included: false },
            ],
        },
        pro: {
            title: 'Pro',
            features: [
                { text: 'Unlimited subscriptions', included: true },
                { text: 'Unlimited responsibilities', included: true },
                { text: 'Recurring tasks', included: true },
                { text: 'Unlimited AI Assistant', included: true },
                { text: 'Activity history', included: true },
                { text: 'Export Data (CSV/PDF)', included: true },
                { text: 'Advanced Filter & Calendar', included: true },
                { text: 'Access All Pro Features', included: true },
            ],
        },
    },
    tr: {
        free: {
            title: 'Ücretsiz',
            features: [
                { text: `${FREE_LIMITS.maxSubscriptions} abonelik limiti`, included: true },
                { text: `${FREE_LIMITS.maxResponsibilities} sorumluluk limiti`, included: true },
                { text: 'Hatırlatıcılar', included: true },
                { text: 'AI Analiz (Ayda 3 Soru)', included: true },
                { text: 'İşlem geçmişi', included: true },
                { text: 'Veri Dışa Aktarma (CSV/PDF)', included: false },
                { text: 'Gelişmiş Filtreleme', included: false },
                { text: 'Tekrarlayan görevler', included: false },
            ],
        },
        pro: {
            title: 'Pro',
            features: [
                { text: 'Sınırsız abonelik takibi', included: true },
                { text: 'Sınırsız sorumluluk takibi', included: true },
                { text: 'Tekrarlayan görevler', included: true },
                { text: 'Sınırsız AI Finans Asistanı', included: true },
                { text: 'İşlem geçmişi', included: true },
                { text: 'CSV/PDF Rapor Dışa Aktar', included: true },
                { text: 'Gelişmiş Filtre & Takvim', included: true },
                { text: 'Her Şeyi Sınırsız Kullan', included: true },
            ],
        },
    },
};


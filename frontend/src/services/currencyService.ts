type Rates=Record<string,number>|null;
const pending=new Map<string,Promise<Rates>>();
async function fetchRates(baseCurrency:string):Promise<Rates>{
        try {

            const response = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(baseCurrency)}`, { signal: AbortSignal.timeout(10000) });
            if (!response.ok) throw new Error('RATES_UNAVAILABLE');
            const data = await response.json();

            if (data?.result === 'success' && data.rates && typeof data.rates==='object' && !Array.isArray(data.rates) &&
                (!data.base_code || data.base_code===baseCurrency)) {
                return data.rates;
            }
            return null;
        } catch (error) {
            // The caller exposes retry without reporting account data.
            return null;
        }
}
export const CurrencyService = {
    getRates(baseCurrency='TRY'):Promise<Rates>{
        const current=pending.get(baseCurrency);
        if(current)return current;
        const request=fetchRates(baseCurrency).finally(()=>pending.delete(baseCurrency));
        pending.set(baseCurrency,request);
        return request;
    },
    convertAmount: async (amount: number, fromCurrency: string, toCurrency: string): Promise<number> => {
        if (fromCurrency === toCurrency) return amount;

        const rates = await CurrencyService.getRates(fromCurrency);
        const rate = rates?.[toCurrency];
        if (typeof rate==='number' && Number.isFinite(rate) && rate>0 && Number.isFinite(amount*rate)) {
            return amount * rate;
        }
        throw new Error('RATES_UNAVAILABLE');
    }
};


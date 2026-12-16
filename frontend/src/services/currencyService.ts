type Rates=Record<string,number>|null;
const pending=new Map<string,Promise<Rates>>();
async function fetchRates(baseCurrency:string):Promise<Rates>{
        try {

            const response = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(baseCurrency)}`, { signal: AbortSignal.timeout(10000) });
            if (!response.ok) throw new Error('RATES_UNAVAILABLE');
            const data = await response.json();

            if (data && data.result === 'success') {
                return data.rates;
            }
            return null;
        } catch (error) {
            console.error('Error fetching currency rates:', error);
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
        if (rates && rates[toCurrency]) {
            return amount * rates[toCurrency];
        }
        throw new Error('RATES_UNAVAILABLE');
    }
};


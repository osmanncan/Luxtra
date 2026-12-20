import type {PurchasesPackage} from 'react-native-purchases';

const playIds={MONTHLY:'pro_monthly:monthly-base',ANNUAL:'pro_yearly:yearly-base'};

export function availablePlans(packages:PurchasesPackage[]){
  return (['MONTHLY','ANNUAL'] as const).flatMap(period=>{
    const pkg=packages.find(p=>p.packageType===period && p.product?.identifier===playIds[period] && p.product.priceString?.trim());
    return pkg?[pkg]:[];
  });
}

export function yearlySavings(packages:PurchasesPackage[]){
  const monthly=packages.find(p=>p.packageType==='MONTHLY')?.product;
  const yearly=packages.find(p=>p.packageType==='ANNUAL')?.product;
  if(!monthly?.currencyCode||monthly.currencyCode!==yearly?.currencyCode||
      !(monthly.price>0)||!(yearly.price>0))return null;
  const discount=Math.round(100*(1-yearly.price/(monthly.price*12)));
  return discount>0&&discount<100?discount:null;
}

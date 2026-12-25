// Hourly SOL/USDC mean-reversion paper bot with drawdown guard (bars-replay/v1).
// Log price z-scored vs trailing 18h mean/sd; z<=-0.8 bought (sized by stretch,
// max 4), 24h return worse than -10% skipped (knife guard), portfolio drawdown
// guard scales exposure (half at -5% from peak, quarter at -10%). Bar 0 opens a
// defensive 32% deep-pool-tilted basket; signals from bar 8, rebalance every 6h,
// 5% band, -8% cut when z still falling. Deterministic, paper money.
import { runBars, type BarsState, type OrderInput } from './vendor/makefun-bars.ts';
const REBALANCE_EVERY = 6, BAND = 0.05, SLIPPAGE_BPS = 300;
const DEEP = new Set(['SOL','JITOSOL','WETH']);
let peakEquity = 0;

const history = new Map<string, number[]>();
let target = new Map<string, number>();
let lastRebalance = -10;
function execute(state: BarsState): OrderInput[] {
  const equity = Number(state.equity); const orders: OrderInput[] = [];
  const buys: Array<{symbol:string; amount:bigint}> = [];
  for (const {symbol} of state.hello.symbols) {
    const pos = state.positions.get(symbol);
    const held = pos ? Number(state.value(symbol, pos.qty)) : 0;
    const diff = (target.get(symbol) ?? 0) * equity - held;
    if (Math.abs(diff) < BAND * equity) continue;
    if (diff < 0 && pos && pos.qty > 0n) {
      const qty = -diff >= held * 0.98 ? pos.qty : (pos.qty * BigInt(Math.floor(-diff))) / BigInt(Math.max(1, Math.floor(held)));
      if (qty > 0n) orders.push({side:'sell', symbol, qty, max_slippage_bps: SLIPPAGE_BPS});
    } else if (diff > 0) buys.push({symbol, amount: BigInt(Math.floor(diff))});
  }
  let cashLeft = state.cash;
  for (const buy of buys) {
    const amount = buy.amount < cashLeft ? buy.amount : cashLeft;
    if (amount < BigInt(state.hello.fees.min_notional_quote_units)) continue;
    const impact = state.impactBps(buy.symbol, amount);
    if (impact !== null && impact > 150n) continue;
    orders.push({side:'buy', symbol:buy.symbol, notional_quote_units:amount, max_slippage_bps:SLIPPAGE_BPS});
    cashLeft -= amount;
  }
  return orders.slice(0, state.hello.caps.max_orders_per_bar);
}
function record(state: BarsState, batch: {bars: Array<{symbol:string;c:string}>}) {
  for (const bar of batch.bars) {
    const scale = state.symbols.get(bar.symbol)?.price_scale ?? 0;
    const list = history.get(bar.symbol) ?? [];
    list.push(Number(BigInt(bar.c)) / 10 ** scale);
    history.set(bar.symbol, list);
  }
}

function zScore(values:number[]):number {
  const w = values.slice(-18).map(v=>Math.log(v)); if (w.length<10) return 0;
  const mean=w.reduce((a,b)=>a+b,0)/w.length;
  const sd=Math.sqrt(w.reduce((a,v)=>a+(v-mean)**2,0)/w.length);
  return sd<1e-9?0:(w[w.length-1]-mean)/sd;
}
function ret24(values:number[]):number { return values.length<=24?0:values[values.length-1]/values[values.length-25]-1; }
function plan(state:BarsState): Map<string,number> {
  const equity=Number(state.equity); peakEquity=Math.max(peakEquity,equity);
  const dd=peakEquity>0?1-equity/peakEquity:0;
  const guard=Math.max(0.25,1-10*dd);
  const symbols=state.hello.symbols.map(s=>s.symbol).filter(s=>(history.get(s)?.length??0)>=11);
  const basket12=symbols.reduce((a,s)=>{const v=history.get(s)!;return a+(v.length>12?v[v.length-1]/v[v.length-13]-1:0);},0)/Math.max(1,symbols.length);
  let exposure=0.55*guard; if(basket12<-0.03)exposure*=0.6; if(basket12<-0.07)exposure*=0.6;
  exposure=Math.max(0.1,Math.min(0.8,exposure));
  const cap=state.hello.caps.max_weight_bps/10000-0.01;
  const cands=symbols.map(s=>({symbol:s,z:zScore(history.get(s)!),r24:ret24(history.get(s)!)}))
    .filter(x=>x.z<=-0.8&&x.r24>-0.10).sort((a,b)=>a.z-b.z).slice(0,4);
  const weights=new Map<string,number>();
  if(!cands.length){const deep=symbols.filter(s=>DEEP.has(s));
    for(const s of deep)weights.set(s,Math.min(cap,(0.28*guard)/Math.max(1,deep.length)));return weights;}
  const total=cands.reduce((a,x)=>a+Math.abs(x.z),0);
  for(const c of cands)weights.set(c.symbol,Math.min(cap,(exposure*Math.abs(c.z))/total));
  return weights;
}
await runBars({ onBatch(state,batch) {
  record(state,batch); if(state.warmingUp) return [];
  const seq=state.seq-state.warmupBars; peakEquity=Math.max(peakEquity,Number(state.equity));
  if(seq===0){const syms=state.hello.symbols.map(s=>s.symbol).filter(s=>state.close(s)!==null);
    target=new Map(syms.map(s=>[s,DEEP.has(s)?0.08:0.02]));lastRebalance=seq;return execute(state);}
  if(seq>=8&&seq%REBALANCE_EVERY===0){target=plan(state);lastRebalance=seq;return execute(state);}
  const cuts:OrderInput[]=[];
  for(const [symbol,pos] of state.positions){const v=history.get(symbol)??[];
    if(pos.cost>0n&&Number(state.value(symbol,pos.qty))<0.92*Number(pos.cost)&&zScore(v)<-1.4){
      cuts.push({side:'sell',symbol,qty:pos.qty,max_slippage_bps:SLIPPAGE_BPS});target.delete(symbol);}}
  if(cuts.length)return cuts;
  if(seq===lastRebalance+1)return execute(state);
  return [];
}});

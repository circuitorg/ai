import { agent, setting } from "circuit:sdk";

export default agent({
  every: "1h",
  state: { runs: 0 },
  settings: {
    leverage: setting.int({ default: 2, min: 1, max: 10, description: "Leverage multiple for BTC." }),
  },
  async run(ctx) {
    ctx.state.runs += 1;
    const { price, bars } = await ctx.data.prices("hypercore:BTC", { interval: "1h", bars: 24 });
    const first = bars?.[0];
    if (!price || !first) return ctx.log("BTC has under 24h of history; waiting.");
    const rising = price.gt(first.open);
    const long = (await ctx.portfolio.perp("hyperliquid", "BTC"))?.side === "long";
    if (rising === long) return ctx.log(`BTC $${price} is ${rising ? "up" : "down"} over 24h; holding.`);
    if (long) {
      await ctx.log(`BTC $${price} turned down over 24h; closing long.`);
      await ctx.hyperliquid.close("BTC", { expectedSide: "long" });
      return;
    }
    const [usdc, market] = await Promise.all([
      ctx.portfolio.balance("hypercore:USDC"),
      ctx.hyperliquid.market("BTC"),
    ]);
    const notional = (ctx.amount ? ctx.amount.min(usdc) : usdc).mul("0.95").mul(ctx.settings.leverage);
    if (!market) return ctx.log("BTC market unavailable; waiting.");
    if (market.minimumNotional && notional.sub(market.sizeStep ? price.mul(market.sizeStep) : 0).lt(market.minimumNotional))
      return ctx.log(`Waiting for funds: ${notional} USDC cannot cover a ${market.minimumNotional} USDC minimum order.`);
    await ctx.log(`BTC $${price} is up over 24h; opening ${notional} USDC long.`);
    await ctx.hyperliquid.open(
      { asset: "BTC", side: "long", value: notional, margin: { mode: "isolated", leverage: ctx.settings.leverage } },
      { once: "open-btc", per: "hour" },
    );
  },
});

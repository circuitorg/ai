// Every agent the harness can reach, by registry slug.
import type { Adapter } from "./adapter";
import { bankr } from "./bankr";
import { circuit } from "./circuit";
import { coinbase } from "./coinbase";
import { kraken } from "./kraken";
import { minara } from "./minara";
import { nansen } from "./nansen";
import { okx } from "./okx";
import { phantom } from "./phantom";
import { supertake } from "./supertake";
import { truenorth } from "./truenorth";
import { virtuals } from "./virtuals";
import { wayfinder } from "./wayfinder";

export const ADAPTERS: Record<string, Adapter> = { bankr, circuit, "coinbase-chatgpt": coinbase, "kraken-assistant": kraken, minara, nansen, "okx-agent-trade-kit": okx, "phantom-mcp": phantom, supertake, truenorth, virtuals, wayfinder };

// A browser with a wallet in it, for products that sign users in by wallet. The wallet is a fresh
// key that holds nothing; it lives beside the held-out patterns so the same account is reused.
// Signing happens here, outside the page, so the page never holds the key.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { type BrowserContext, chromium, type Page } from "playwright-core";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { HELD_OUT_DIR } from "../pipeline/paths";

const keyFile = path.join(HELD_OUT_DIR, "wallet.key");
let cachedAccount: ReturnType<typeof privateKeyToAccount> | null = null;
export function account() {
  if (!cachedAccount) {
    mkdirSync(path.dirname(keyFile), { recursive: true });
    if (!existsSync(keyFile)) writeFileSync(keyFile, generatePrivateKey(), { mode: 0o600 });
    cachedAccount = privateKeyToAccount(readFileSync(keyFile, "utf8").trim() as `0x${string}`);
  }
  return cachedAccount;
}

// What the page sees: a standard injected wallet (EIP-1193, announced over EIP-6963) that answers
// account and chain questions itself and passes signing requests out to `signer`.
const PROVIDER = (address: string) => `(() => {
  let chain = "0x1";
  const listeners = {};
  const emit = (event, value) => (listeners[event] || []).forEach((listener) => listener(value));
  const provider = {
    isMetaMask: true,
    selectedAddress: ${JSON.stringify(address)},
    on: (event, listener) => ((listeners[event] = listeners[event] || []).push(listener), provider),
    removeListener: (event, listener) => ((listeners[event] = (listeners[event] || []).filter((held) => held !== listener)), provider),
    request: async ({ method, params }) => {
      if (method === "eth_requestAccounts" || method === "eth_accounts") return [${JSON.stringify(address)}];
      if (method === "eth_chainId") return chain;
      if (method === "net_version") return String(parseInt(chain, 16));
      if (method === "wallet_switchEthereumChain") { chain = params[0].chainId; emit("chainChanged", chain); return null; }
      if (method === "wallet_addEthereumChain" || method === "wallet_watchAsset") return null;
      if (method === "wallet_requestPermissions" || method === "wallet_getPermissions") return [{ parentCapability: "eth_accounts" }];
      if (method === "personal_sign" || method === "eth_signTypedData_v4") return window.signer(method, params);
      if (method === "eth_getBalance") return "0x0";
      throw Object.assign(new Error("The wallet does not support " + method), { code: 4200 });
    },
  };
  window.ethereum = provider;
  const announce = () => window.dispatchEvent(new CustomEvent("eip6963:announceProvider", { detail: Object.freeze({ info: { uuid: "b3a1c0de-0000-4000-8000-000000000001", name: "MetaMask", icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>", rdns: "io.metamask" }, provider }) }));
  window.addEventListener("eip6963:requestProvider", announce);
  announce();
})();`;

// One persistent browser profile per agent, so a sign-in survives between runs.
export async function walletBrowser(agent: string): Promise<BrowserContext> {
  const signer = account();
  const context = await chromium.launchPersistentContext(path.join(HELD_OUT_DIR, "profiles", agent), {
    headless: true,
    executablePath: process.env.CHROMIUM_PATH?.trim() || undefined,
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 2,
  });
  await context.exposeBinding("signer", async (_source, method: string, params: string[]) => {
    if (method === "personal_sign") {
      const [message = ""] = params;
      return signer.signMessage({ message: message.startsWith("0x") ? { raw: message as `0x${string}` } : message });
    }
    const typed = JSON.parse(params[1] as string);
    return signer.signTypedData({ domain: typed.domain, types: typed.types, primaryType: typed.primaryType, message: typed.message });
  });
  await context.addInitScript(PROVIDER(signer.address));
  // A software passkey authenticator on every page, for products that link a passkey to the account.
  const passkeys = async (page: Page) => {
    const session = await context.newCDPSession(page);
    await session.send("WebAuthn.enable");
    await session.send("WebAuthn.addVirtualAuthenticator", { options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  };
  context.on("page", (page) => void passkeys(page).catch(() => undefined));
  for (const page of context.pages()) await passkeys(page);
  return context;
}

// The one place the site's name, address, and operator attribution live.
export const SITE = { name: "Agentic Trading", origin: "https://agentictrading.xyz" };
export const METHODOLOGY = "0.3";

export const OPERATOR = {
  name: "Selv Labs",
  product: "Circuit",
  circuitUrl: "https://circuit.org",
  appUrl: "https://app.circuit.org",
  docsUrl: "https://docs.circuit.org",
  safetyUrl: "https://circuit.org/articles/safety",
  strategiesUrl: "https://circuit.org/strategies",
  aiRepoUrl: "https://github.com/circuitorg/ai",
  repoUrl: "https://github.com/circuitorg/ai/tree/main/benchmarks/agentic-trading",
};

// Structured-data publisher and editorial identity for agentictrading.xyz.
export const PUBLISHER = {
  "@type": "Organization",
  name: SITE.name,
  url: SITE.origin,
  parentOrganization: {
    "@type": "Organization",
    name: OPERATOR.name,
    url: OPERATOR.circuitUrl,
  },
};
export const EDITORIAL_TEAM = { "@type": "Organization", name: `${SITE.name} Research`, url: `${SITE.origin}/methodology` };

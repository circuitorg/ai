// Cross-checks the curated inputs: every reference resolves and every template can be rendered.
import { agents, heldOutTemplates, publicTemplates, suites, venues } from "./store";

const problems: string[] = [];
const unique = (kind: string, ids: string[]) => {
  for (const id of ids) if (ids.indexOf(id) !== ids.lastIndexOf(id)) problems.push(`${kind} ${id} is declared twice`);
};
const venueSlugs = new Set(venues().map((venue) => venue.slug));
unique("agent", agents().map((agent) => agent.slug));
for (const agent of agents()) {
  for (const venue of agent.venues) if (!venueSlugs.has(venue)) problems.push(`${agent.slug}: unknown venue ${venue}`);
}
const categories = (group: string) =>
  new Set(suites().filter((suite) => suite.group === group).flatMap((suite) => suite.categories.map((c) => c.slug)));
const templates = [...publicTemplates(), ...heldOutTemplates()];
unique("template", templates.map((template) => template.id));
for (const template of templates) {
  const where = `${template.visibility} template ${template.id}`;
  if (template.group !== "open" && !categories(template.group).has(template.category))
    problems.push(`${where}: unknown category ${template.category}`);
  if (template.group === "research" && !template.answer) problems.push(`${where}: research needs an answer`);
  if (template.group === "execution" && !template.venues?.length) problems.push(`${where}: execution needs venues`);
  for (const venue of template.venues ?? []) if (!venueSlugs.has(venue)) problems.push(`${where}: unknown venue ${venue}`);
  const choice = template.answer?.kind === "choice";
  if (choice && (template.params.candidates?.length ?? 0) < 3) problems.push(`${where}: a choice needs 3 candidates`);
  for (const [, name] of template.pattern.matchAll(/\{(\w+)\}/g))
    if (!(choice && "abc".includes(name ?? "")) && !template.params[name ?? ""])
      problems.push(`${where}: no values for {${name}}`);
}
// A public clone has no held-out folder: it validates the public half, and `bun run edition` (which
// needs the folder) refuses to run there.
if (heldOutTemplates().length === 0) console.log("no held-out templates (set HELD_OUT_DIR for the operator's checks): public patterns only");
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`valid: ${agents().length} agents, ${publicTemplates().length} public and ${heldOutTemplates().length} held-out templates`);

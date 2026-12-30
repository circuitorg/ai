// Puts the weekly run on this Mac's schedule (launchd), Mondays at 09:00, or takes it off.
//   bun harness/schedule.ts install | remove
// The job gets this shell's PATH and CHROMIUM_PATH; keys come from secrets.json beside the held-out
// patterns, since launchd does not load a shell profile.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { HELD_OUT_DIR, ROOT } from "../pipeline/paths";

const LABEL = "xyz.agentictrading.weekly";
const plist = path.join(homedir(), "Library", "LaunchAgents", `${LABEL}.plist`);
const log = path.join(HELD_OUT_DIR, "weekly.log");
const entry = (key: string, value: string) => `<key>${key}</key><string>${value}</string>`;
const [verb] = process.argv.slice(2);
if (verb === "install") {
  mkdirSync(path.dirname(plist), { recursive: true });
  writeFileSync(
    plist,
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  ${entry("Label", LABEL)}
  <key>ProgramArguments</key><array><string>${process.execPath}</string><string>${path.join(ROOT, "harness", "weekly.ts")}</string></array>
  ${entry("WorkingDirectory", ROOT)}
  <key>EnvironmentVariables</key><dict>${entry("PATH", process.env.PATH ?? "")}${entry("CHROMIUM_PATH", process.env.CHROMIUM_PATH ?? "")}</dict>
  <key>StartCalendarInterval</key><dict><key>Weekday</key><integer>1</integer><key>Hour</key><integer>9</integer><key>Minute</key><integer>0</integer></dict>
  ${entry("StandardOutPath", log)}
  ${entry("StandardErrorPath", log)}
</dict></plist>
`,
  );
  await Bun.$`launchctl bootout gui/${process.getuid?.()}/${LABEL}`.nothrow().quiet();
  await Bun.$`launchctl bootstrap gui/${process.getuid?.()} ${plist}`;
  console.log(`scheduled: Mondays 09:00, log at ${log}`);
} else if (verb === "remove") {
  await Bun.$`launchctl bootout gui/${process.getuid?.()}/${LABEL}`.nothrow().quiet();
  rmSync(plist, { force: true });
  console.log("removed");
} else throw new Error("usage: bun harness/schedule.ts install | remove");

import { readdirSync, readFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";

export interface Scenario {
  name: string;
  content: string;
}

export interface Requirement {
  name: string;
  slug: string;
  text: string;
  scenarios: Scenario[];
}

export interface Capability {
  name: string;
  specPath: string;
  requirements: Requirement[];
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function parseSpecFile(content: string): Requirement[] {
  const requirements: Requirement[] = [];
  const lines = content.split("\n");

  let currentReq: Requirement | null = null;
  let currentScenario: Scenario | null = null;
  let buffer: string[] = [];

  function flushScenario() {
    if (currentScenario) {
      currentScenario.content = buffer.join("\n").trim();
      buffer = [];
    }
  }

  function flushRequirement() {
    flushScenario();
    if (currentReq) {
      if (!currentScenario) {
        currentReq.text = buffer.join("\n").trim();
        buffer = [];
      }
      requirements.push(currentReq);
    }
  }

  for (const line of lines) {
    const reqMatch = line.match(/^###\s+Requirement:\s*(.+)/);
    const scenarioMatch = line.match(/^####\s+Scenario:\s*(.+)/);

    if (reqMatch) {
      flushRequirement();
      currentReq = {
        name: reqMatch[1].trim(),
        slug: slugify(reqMatch[1].trim()),
        text: "",
        scenarios: [],
      };
      currentScenario = null;
      buffer = [];
    } else if (scenarioMatch && currentReq) {
      flushScenario();
      if (!currentScenario) {
        currentReq.text = buffer.join("\n").trim();
        buffer = [];
      }
      currentScenario = { name: scenarioMatch[1].trim(), content: "" };
      currentReq.scenarios.push(currentScenario);
      buffer = [];
    } else {
      buffer.push(line);
    }
  }

  flushRequirement();
  return requirements;
}

export function parseSpecs(repoPath: string, openspecPath: string): Capability[] {
  const specsDir = resolve(repoPath, openspecPath, "specs");

  if (!existsSync(specsDir)) {
    return [];
  }

  const entries = readdirSync(specsDir, { withFileTypes: true });
  const capabilities: Capability[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;

    const specFile = join(specsDir, entry.name, "spec.md");
    if (!existsSync(specFile)) continue;

    const content = readFileSync(specFile, "utf-8");
    const requirements = parseSpecFile(content);
    const relPath = `openspec/specs/${entry.name}/spec.md`;

    for (const req of requirements) {
      req.slug = `${relPath}#${req.slug}`;
    }

    capabilities.push({
      name: entry.name,
      specPath: relPath,
      requirements,
    });

    if (requirements.length === 0) {
      console.warn(`Warning: ${relPath} contains no requirements`);
    }
  }

  return capabilities.sort((a, b) => a.name.localeCompare(b.name));
}

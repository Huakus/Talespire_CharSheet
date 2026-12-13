import { describe, expect, it } from "vitest";
import { build, parseSync, type ESTree } from "vite";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

function walk(node: ESTree.Node, visit: (node: ESTree.Node) => void): void {
  visit(node);
  for (const value of Object.values(node)) {
    for (const child of Array.isArray(value) ? value : [value]) {
      if (child && typeof child === "object" && typeof child.type === "string") walk(child as ESTree.Node, visit);
    }
  }
}

function staticString(node: ESTree.Node): string | null {
  if (node.type === "Literal" && typeof node.value === "string") return node.value;
  if (node.type === "TemplateLiteral" && node.expressions.length === 0) return node.quasis.map(part => part.value.cooked ?? part.value.raw).join("");
  return null;
}

/** Part of the default V2 checks: mocking import() misses production CSS preloads. */
describe("production interface styles", () => {
  it("preloads each presentation's own CSS, including Nueva", async () => {
    // Keep production minification enabled: the original ternary worked without
    // minification, but its CSS preload branches were merged in the real build.
    const result = await build({ logLevel: "silent", build: { write: false, emptyOutDir: false } });
    if (Array.isArray(result) || !("output" in result)) throw new Error("Expected one in-memory production bundle");
    const htmlAsset = result.output.find(output => output.type === "asset" && output.fileName === "v2.html");
    if (!htmlAsset || htmlAsset.type !== "asset") throw new Error("Missing production HTML");
    const html = String(htmlAsset.source);
    const bootstrap = html.match(/<script id="talespire-callbacks">([\s\S]*?)<\/script>/);
    expect(bootstrap, "Callbacks must be synchronous and independent of the application bundle").not.toBeNull();
    expect(html.indexOf('id="talespire-callbacks"')).toBeLessThan(html.indexOf('type="module"'));
    const earlyWindow: {
      onStateChangeEvent?: (event: unknown) => void;
      __taleSpireCallbacks?: { connect(handlers: Record<string, (event: unknown) => void>): void };
    } = {};
    runInNewContext(bootstrap![1]!, { window: earlyWindow });
    const manifest = JSON.parse(readFileSync("manifest.json", "utf8"));
    for (const subscriptions of Object.values(manifest.api.subscriptions)) {
      for (const name of Object.values(subscriptions as Record<string, string>)) {
        expect(typeof Reflect.get(earlyWindow, name), `Missing TaleSpire callback: ${name}`).toBe("function");
      }
    }
    const received: unknown[] = [];
    const initialized = { kind: "hasInitialized" };
    expect(earlyWindow.onStateChangeEvent!(initialized)).toBeUndefined();
    earlyWindow.__taleSpireCallbacks!.connect({ onStateChangeEvent: (event: unknown) => received.push(event) });
    expect(received).toEqual([initialized]);
    const entry = result.output.find(output => output.type === "chunk" && output.isEntry);
    if (!entry || entry.type !== "chunk") throw new Error("Application entry not emitted");
    const source = parseSync("entry.js", entry.code).program;
    let dependencyMap: string[] = [];
    walk(source, node => {
      if (node.type === "VariableDeclarator" && node.id.type === "Identifier" && node.id.name === "__vite__mapDeps") {
        walk(node, child => {
          if (child.type === "ArrayExpression") {
            const values = child.elements.flatMap(value => value?.type === "Literal" && typeof value.value === "string" ? [value.value] : []);
            if (values.some(value => value.endsWith(".css"))) dependencyMap = values;
          }
        });
      }
    });
    const preloads = new Map<string, string[]>();
    walk(source, node => {
      if (node.type === "CallExpression" && node.arguments.length >= 2) {
        const imported: string[] = [];
        walk(node.arguments[0]!, child => {
          if (child.type === "ImportExpression") {
            const path = staticString(child.source);
            if (path !== null) imported.push(path);
          }
        });
        const dependencies = node.arguments[1]!;
        if (imported.length && dependencies.type === "CallExpression" && dependencies.arguments[0]?.type === "ArrayExpression") {
          const paths = dependencies.arguments[0].elements.map(index => index?.type === "Literal" && typeof index.value === "number" ? dependencyMap[index.value] : undefined)
            .filter((path): path is string => path !== undefined);
          for (const path of imported) preloads.set(path, paths);
        }
      }
    });
    const css = (paths: string[]): string => paths.filter(path => path.endsWith(".css")).map(path => {
      const fileName = new URL(path, `https://bundle.invalid/${entry.fileName}`).pathname.slice(1);
      const asset = result.output.find(output => output.fileName === fileName);
      if (!asset || asset.type !== "asset") throw new Error(`Missing preloaded stylesheet: ${path}`);
      return typeof asset.source === "string" ? asset.source : new TextDecoder().decode(asset.source);
    }).join("\n");
    const next = [...preloads].find(([path]) => path.includes("next-views"));
    const classic = [...preloads].find(([path]) => path.includes("classic-views"));
    expect(next, "Nueva must have its own preload branch").toBeDefined();
    expect(classic, "Actual must have its own preload branch").toBeDefined();
    expect(css(next![1]).includes(".next-interface"), "Nueva must preload its own styles").toBe(true);
    expect(css(next![1]).includes(".damage-type"), "Nueva must load the shared damage text colors").toBe(true);
    expect(css(next![1]).includes(".nr-resource-heading"), "Nueva must preload the compact resource styles").toBe(true);
    expect(css(next![1]).includes(".sheet-hero"), "Nueva must not preload Actual's styles").toBe(false);
    expect(css(classic![1]).includes(".sheet-hero"), "Actual must preload its own styles").toBe(true);
    expect(css(classic![1]).includes(".next-interface"), "Actual must not preload Nueva's styles").toBe(false);
    const workspace=result.output.find(output=>output.type==='chunk'&&Object.keys(output.modules).some(id=>id.replaceAll('\\','/').endsWith('/src/ui/next/next-workspace.ts')));
    if(!workspace||workspace.type!=='chunk')throw new Error('Missing Nueva action panels');
    const collectStatic=(fileName:string,seen=new Set<string>()):string[]=>{
      if(seen.has(fileName))return [];seen.add(fileName);
      const chunk=result.output.find(output=>output.type==='chunk'&&output.fileName===fileName);
      if(!chunk||chunk.type!=='chunk')return [];
      return [...Object.keys(chunk.modules),...chunk.imports.flatMap(path=>collectStatic(path,seen))];
    };
    const modules=collectStatic(workspace.fileName).map(id=>id.replaceAll('\\','/'));
    expect(modules.some(id=>id.endsWith('/src/ui/browser-app.ts')),'Dedicated editors must not load the full character controller').toBe(false);
    expect(modules.some(id=>id.endsWith('/src/ui/character-builder.ts')),'Dedicated editors must not load the creation wizard').toBe(false);
    const allModules=result.output.flatMap(output=>output.type==='chunk'?Object.keys(output.modules).map(id=>id.replaceAll('\\','/')):[]);
    expect(allModules.some(id=>id.endsWith('/phb-spells-runtime.json')),'Ship the precompiled official catalog').toBe(true);
    for(const source of ['phb-spells-source.ts','phb-srd-spells.json','spells-es-2014.json','phb-additional-spells.json','xanathar-spells.json']) {
      expect(allModules.some(id=>id.endsWith('/'+source)),`Build-time source ${source} must not ship`).toBe(false);
    }
    expect(modules.some(id=>id.endsWith('/src/ui/next/next-character-panel.css?inline')),'Player panels ship Nueva styles').toBe(true);
    expect(modules.some(id=>id.endsWith('/src/styles.css?inline')),'Opening a character panel must not load classic styles').toBe(false);
  }, 30_000);
});

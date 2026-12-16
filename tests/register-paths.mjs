import fs from "node:fs";
import path from "node:path";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const candidate = path.resolve(
        process.cwd(),
        "src",
        specifier.slice(2),
      );
      const filePath = fs.existsSync(`${candidate}.ts`)
        ? `${candidate}.ts`
        : `${candidate}.tsx`;
      return { shortCircuit: true, url: pathToFileURL(filePath).href };
    }
    return nextResolve(specifier, context);
  },
});

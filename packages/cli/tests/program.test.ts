import { describe, expect, test } from "bun:test";
import type { Command, Option } from "commander";
import { createProgram } from "../src/program";
import { bundleCommand } from "../src/commands/bundle";
import { simulateCommand } from "../src/commands/simulate";
import { initCommand } from "../src/commands/init";
import { replay } from "../src/commands/replay";
import { dev } from "../src/commands/dev";

const realCommands: Command[] = [
  bundleCommand,
  simulateCommand,
  initCommand,
  replay,
  dev,
];

/** What a user types for an option, and whether it takes a value. */
const shape = (option: Option) => ({
  flags: option.long ?? option.short,
  short: option.short,
  negate: option.negate,
  takesValue: option.required || option.optional,
});

/**
 * The top-level commands are proxies that forward to the real ones. A flag
 * the real command accepts but the proxy does not declare is rejected with
 * "unknown option" before the real command ever sees it.
 */
describe("top-level program", () => {
  const program = createProgram();

  for (const real of realCommands) {
    test(`"${real.name()}" accepts every option of the real command`, () => {
      const proxy = program.commands.find((c) => c.name() === real.name());
      expect(proxy).toBeDefined();
      const proxyShapes = proxy!.options.map(shape);
      for (const option of real.options) {
        expect(proxyShapes).toContainEqual(shape(option));
      }
    });

    test(`"${real.name()}" takes the same positional arguments`, () => {
      const proxy = program.commands.find((c) => c.name() === real.name());
      expect(proxy!.registeredArguments.map((a) => a.name())).toEqual(
        real.registeredArguments.map((a) => a.name()),
      );
    });
  }
});

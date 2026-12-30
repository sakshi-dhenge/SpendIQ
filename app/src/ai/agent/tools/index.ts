import { find } from './find.ts';
import { ahead, month } from './ahead.ts';
import { calc } from './calc.ts';
import { read } from './read.ts';
import type { ToolName } from '../types.ts';
import type { Tool } from '../context.ts';
import { agentCopy } from '../../../i18n/agent.ts';
import { known } from '../known/tool.ts';
import { doTool } from './do.ts';
import { look } from './look.ts';
import { shops } from './shops.ts';
import { status } from './status.ts';
import { web } from './web.ts';
import { workOutTool } from './workOut.ts';

/** Everything the model may ask the phone to run. A new tool is a file beside these and a line here. */
export const TOOL: Record<ToolName, Tool> = { find, read, ahead, month, calc, look, work_out: workOutTool, status, known: { ...known, working: (_, lang) => agentCopy[lang].working.think }, shops, web, do: doTool };

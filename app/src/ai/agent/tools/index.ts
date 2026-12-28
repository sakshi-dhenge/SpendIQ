import type { ToolName } from '../types.ts';
import type { Tool } from '../context.ts';
import { doTool } from './do.ts';
import { look } from './look.ts';
import { shops } from './shops.ts';
import { status } from './status.ts';
import { web } from './web.ts';
import { workOutTool } from './workOut.ts';

/** Everything the model may ask the phone to run. A new tool is a file beside these and a line here. */
export const TOOL: Record<ToolName, Tool> = { look, work_out: workOutTool, status, shops, web, do: doTool };

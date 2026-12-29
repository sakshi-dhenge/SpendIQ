import { requireOptionalNativeModule } from 'expo';
import type { Word } from '../../src/core/statement/read.ts';

type Result = { pages: Word[][]; sizes: [number, number][] } | { error: 'locked' | 'invalid' };
export const statementText = requireOptionalNativeModule<{ read(uri: string, password: string): Promise<Result> }>('StatementText');

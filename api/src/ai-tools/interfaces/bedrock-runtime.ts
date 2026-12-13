import type { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';

export type BedrockRuntime = Pick<BedrockRuntimeClient, 'send'>;

export const BEDROCK_RUNTIME = Symbol('BEDROCK_RUNTIME');

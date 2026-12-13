import type { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';

export type BedrockClient = Pick<BedrockRuntimeClient, 'send'>;

export const BEDROCK_CLIENT = Symbol('WRITING_LAB_BEDROCK_CLIENT');

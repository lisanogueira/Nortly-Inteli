import {
  BedrockRuntimeClient,
  ConverseCommand,
  type ToolInputSchema,
} from '@aws-sdk/client-bedrock-runtime';
import { z } from 'zod';
import { modelFeedbackSchema } from '../../src/ai-tools/domain/resume-feedback';

const defaultModelIds = [
  'us.amazon.nova-pro-v1:0',
  'amazon.nova-lite-v1:0',
  'us.amazon.nova-2-lite-v1:0',
  'mistral.mistral-large-3-675b-instruct',
  'meta.llama3-3-70b-instruct-v1:0',
  'qwen.qwen3-235b-a22b-2507-v1:0',
  'deepseek.v3.2',
  'openai.gpt-oss-120b-1:0',
];
const modelIds = process.argv.length > 2 ? process.argv.slice(2) : defaultModelIds;

const toolName = 'submit_resume_feedback';
const client = new BedrockRuntimeClient({ region: 'us-east-2' });

function describeError(error: unknown): string {
  const name = error instanceof Error ? error.name : 'UnknownError';
  const message = error instanceof Error ? error.message : String(error);
  return `${name}: ${message}`;
}

async function probeText(modelId: string): Promise<string> {
  try {
    await client.send(
      new ConverseCommand({
        modelId,
        messages: [{ role: 'user', content: [{ text: 'Responda só OK' }] }],
        inferenceConfig: { maxTokens: 20 },
      }),
    );
    return 'ok';
  } catch (error) {
    return describeError(error);
  }
}

async function probeToolChoice(modelId: string): Promise<string> {
  try {
    const response = await client.send(
      new ConverseCommand({
        modelId,
        messages: [
          {
            role: 'user',
            content: [
              {
                text: 'Currículo fictício: Ana, 1 ano de Node.js. Avalie e envie pela ferramenta.',
              },
            ],
          },
        ],
        inferenceConfig: { maxTokens: 1500 },
        toolConfig: {
          tools: [
            {
              toolSpec: {
                name: toolName,
                description: 'Submit the structured resume feedback',
                inputSchema: {
                  json: z.toJSONSchema(modelFeedbackSchema, {
                    io: 'input',
                  }) as ToolInputSchema.JsonMember['json'],
                },
              },
            },
          ],
          toolChoice: { tool: { name: toolName } },
        },
      }),
    );
    const toolUse = response.output?.message?.content?.find((block) => block.toolUse)?.toolUse;
    if (!toolUse) return 'no toolUse block';
    const parsed = modelFeedbackSchema.safeParse(toolUse.input);
    return parsed.success ? 'ok (valid schema)' : 'toolUse returned, schema invalid';
  } catch (error) {
    return describeError(error);
  }
}

async function main(): Promise<void> {
  for (const modelId of modelIds) {
    console.log(`${modelId} text -> ${await probeText(modelId)}`);
    console.log(`${modelId} toolChoice -> ${await probeToolChoice(modelId)}`);
  }
}

void main();

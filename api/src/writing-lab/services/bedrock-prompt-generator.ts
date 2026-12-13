import { ConverseCommand, type ToolInputSchema } from '@aws-sdk/client-bedrock-runtime';
import type { PinoLogger } from 'nestjs-pino';
import { z } from 'zod';
import type { BedrockClient } from '../interfaces/bedrock-client';
import type {
  GeneratedDraft,
  PromptGenerator,
  PromptGeneratorInput,
} from '../interfaces/prompt-generator';
import { promptGeneratorSystem, promptGeneratorUser } from './prompt-generator-instructions';

const toolName = 'submit_essay_prompt';

export const modelDraftSchema = z.object({
  title: z.string().min(3).max(80),
  framing: z.string().min(20).max(300),
  invitation: z.string().min(20).max(500),
  questions: z.array(z.string().min(10).max(300)).min(2).max(4),
  focus: z.string().min(3).max(80),
  tips: z.array(z.string().min(5).max(200)).min(2).max(3),
});

interface BedrockSettings {
  modelId: string;
  timeoutMs: number;
}

export class BedrockPromptGenerator implements PromptGenerator {
  readonly modelId: string;

  constructor(
    private readonly runtime: BedrockClient,
    private readonly settings: BedrockSettings,
    private readonly logger: Pick<PinoLogger, 'info' | 'warn'>,
  ) {
    this.modelId = settings.modelId;
  }

  async generate(input: PromptGeneratorInput): Promise<GeneratedDraft> {
    const command = new ConverseCommand({
      modelId: this.modelId,
      system: [{ text: promptGeneratorSystem }],
      messages: [{ role: 'user', content: [{ text: promptGeneratorUser(input) }] }],
      inferenceConfig: { maxTokens: 1500, temperature: 0.9 },
      toolConfig: {
        tools: [
          {
            toolSpec: {
              name: toolName,
              description: 'Envia o enunciado de redação criado',
              inputSchema: {
                json: z.toJSONSchema(modelDraftSchema, {
                  io: 'input',
                }) as ToolInputSchema.JsonMember['json'],
              },
            },
          },
        ],
        toolChoice: { tool: { name: toolName } },
      },
    });
    const response = await this.runtime.send(command, {
      abortSignal: AbortSignal.timeout(this.settings.timeoutMs),
    });
    const toolUse = response.output?.message?.content?.find((block) => block.toolUse)?.toolUse;
    this.logger.info({
      modelId: this.modelId,
      inputTokens: response.usage?.inputTokens,
      outputTokens: response.usage?.outputTokens,
    });
    return modelDraftSchema.parse(toolUse?.input);
  }
}

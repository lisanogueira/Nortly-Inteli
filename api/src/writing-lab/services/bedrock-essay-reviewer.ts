import { ConverseCommand, type ToolInputSchema } from '@aws-sdk/client-bedrock-runtime';
import type { PinoLogger } from 'nestjs-pino';
import { z } from 'zod';
import { AiUnavailableError } from '../../common/app-error';
import type { BedrockClient } from '../interfaces/bedrock-client';
import type { EssayReview, EssayReviewer, EssayReviewInput } from '../interfaces/essay-reviewer';
import { buildEssayPrompt } from './essay-prompt';

const toolName = 'submit_essay_review';
const maxAttempts = 2;

const observationSchema = z.object({
  quote: z.string().min(3).max(300),
  comment: z.string().min(1).max(500),
  question: z.string().min(1).max(300),
});

export const modelReviewSchema = z.object({
  summary: z.string().min(1).max(600),
  criteria: z
    .array(
      z.object({
        key: z.enum([
          'gramatica',
          'coesao',
          'coerencia',
          'tese',
          'evidencias',
          'perspectivas',
          'storytelling',
        ]),
        level: z.enum(['forte', 'em_desenvolvimento', 'atencao']),
        observations: z.array(observationSchema).max(3),
      }),
    )
    .min(1)
    .max(7),
  structure: z
    .array(
      z.object({
        move: z.enum(['gancho', 'conflito', 'acao', 'virada']),
        present: z.boolean(),
        quote: z.string().max(300).nullable(),
      }),
    )
    .max(4),
  nextSteps: z.array(z.string().min(1).max(300)).max(3),
});

interface BedrockSettings {
  modelId: string;
  timeoutMs: number;
}

class InvalidModelOutputError extends Error {}

export class BedrockEssayReviewer implements EssayReviewer {
  readonly modelId: string;

  constructor(
    private readonly runtime: BedrockClient,
    private readonly settings: BedrockSettings,
    private readonly logger: Pick<PinoLogger, 'info' | 'warn'>,
  ) {
    this.modelId = settings.modelId;
  }

  async review(input: EssayReviewInput): Promise<EssayReview> {
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return await this.converse(input);
      } catch (error) {
        const name = error instanceof Error ? error.name : 'UnknownError';
        this.logger.warn({ modelId: this.modelId, error: name });
      }
    }
    throw new AiUnavailableError();
  }

  private async converse(input: EssayReviewInput): Promise<EssayReview> {
    const prompt = buildEssayPrompt(input);
    const command = new ConverseCommand({
      modelId: this.modelId,
      system: [{ text: prompt.system }],
      messages: [{ role: 'user', content: [{ text: prompt.user }] }],
      inferenceConfig: { maxTokens: 3000, temperature: 0.2 },
      toolConfig: {
        tools: [
          {
            toolSpec: {
              name: toolName,
              description: 'Envia a revisão estruturada da redação',
              inputSchema: {
                json: z.toJSONSchema(modelReviewSchema, {
                  io: 'input',
                }) as ToolInputSchema.JsonMember['json'],
              },
            },
          },
        ],
        toolChoice: { tool: { name: toolName } },
      },
    });
    const startedAt = Date.now();
    const response = await this.runtime.send(command, {
      abortSignal: AbortSignal.timeout(this.settings.timeoutMs),
    });
    const toolUse = response.output?.message?.content?.find((block) => block.toolUse)?.toolUse;
    this.logger.info({
      modelId: this.modelId,
      inputTokens: response.usage?.inputTokens,
      outputTokens: response.usage?.outputTokens,
      latencyMs: Date.now() - startedAt,
    });
    const parsed = modelReviewSchema.safeParse(toolUse?.input);
    if (!parsed.success) throw new InvalidModelOutputError();
    return parsed.data;
  }
}

import { ConverseCommand, type ToolInputSchema } from '@aws-sdk/client-bedrock-runtime';
import type { PinoLogger } from 'nestjs-pino';
import { z } from 'zod';
import { AiUnavailableError } from '../../common/app-error';
import { modelFeedbackSchema } from '../domain/resume-feedback';
import type { BedrockRuntime } from '../interfaces/bedrock-runtime';
import type { ResumeAnalyzer, ResumeFeedback, ResumeInput } from '../interfaces/resume-analyzer';
import { buildResumePrompt } from './resume-prompt';

const toolName = 'submit_resume_feedback';
const maxAttempts = 2;

interface BedrockSettings {
  modelId: string;
  timeoutMs: number;
}

class InvalidModelOutputError extends Error {}

export class BedrockResumeAnalyzer implements ResumeAnalyzer {
  readonly modelId: string;

  constructor(
    private readonly runtime: BedrockRuntime,
    private readonly settings: BedrockSettings,
    private readonly logger: Pick<PinoLogger, 'info' | 'warn'>,
  ) {
    this.modelId = settings.modelId;
  }

  async analyze(input: ResumeInput): Promise<ResumeFeedback> {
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

  private async converse(input: ResumeInput): Promise<ResumeFeedback> {
    const prompt = buildResumePrompt(input);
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
    const parsed = modelFeedbackSchema.safeParse(toolUse?.input);
    if (!parsed.success) throw new InvalidModelOutputError();
    return parsed.data;
  }
}

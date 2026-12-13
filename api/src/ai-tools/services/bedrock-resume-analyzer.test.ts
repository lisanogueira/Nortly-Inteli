import type { ConverseCommand } from '@aws-sdk/client-bedrock-runtime';
import type { ResumeFeedback, ResumeInput } from '../interfaces/resume-analyzer';
import { BedrockResumeAnalyzer } from './bedrock-resume-analyzer';

const secretResume = 'SEGREDO-CURRICULO-12345';

const input: ResumeInput = {
  resumeText: secretResume,
  linkedinText: null,
  github: null,
  career: { careerId: 'backend', name: 'Back-end', summary: '', dayToDay: [], stages: [] },
  jobDescription: null,
};

const feedback: ResumeFeedback = {
  score: 70,
  verdict: 'Bom começo',
  suggestions: [{ id: 's1', priority: 'high', title: 'T', body: 'B', quote: null, rewrite: null }],
  gaps: [],
  jobMatch: null,
};

function toolResponse(toolInput: unknown) {
  return {
    output: { message: { role: 'assistant', content: [{ toolUse: { input: toolInput } }] } },
    usage: { inputTokens: 100, outputTokens: 50 },
  };
}

function setup(responses: (() => unknown)[]) {
  const send = vi.fn<(command: ConverseCommand, options: unknown) => Promise<unknown>>();
  for (const response of responses) send.mockImplementationOnce(() => Promise.resolve(response()));
  const logger = { info: vi.fn(), warn: vi.fn() };
  const analyzer = new BedrockResumeAnalyzer(
    { send },
    { modelId: 'model-x', timeoutMs: 1000 },
    logger,
  );
  return { send, logger, analyzer };
}

it('sends the model id, forced tool choice and the json schema', async () => {
  const { send, analyzer } = setup([() => toolResponse(feedback)]);
  await analyzer.analyze(input);
  const [command, options] = send.mock.calls[0] ?? [];
  expect(command?.input.modelId).toBe('model-x');
  expect(command?.input.toolConfig?.toolChoice).toEqual({
    tool: { name: 'submit_resume_feedback' },
  });
  const tool = command?.input.toolConfig?.tools?.[0]?.toolSpec;
  expect(tool?.name).toBe('submit_resume_feedback');
  expect(tool?.inputSchema?.json).toMatchObject({ type: 'object' });
  expect(options).toHaveProperty('abortSignal');
});

it('returns the parsed tool input', async () => {
  const { analyzer } = setup([() => toolResponse(feedback)]);
  await expect(analyzer.analyze(input)).resolves.toEqual(feedback);
});

it('retries once when the output fails validation', async () => {
  const { send, analyzer } = setup([
    () => toolResponse({ ...feedback, score: 140 }),
    () => toolResponse(feedback),
  ]);
  await expect(analyzer.analyze(input)).resolves.toEqual(feedback);
  expect(send).toHaveBeenCalledTimes(2);
});

it('throws ai_unavailable after two failures', async () => {
  const { send, analyzer } = setup([
    () => ({ output: { message: { content: [] } } }),
    () => toolResponse({}),
  ]);
  await expect(analyzer.analyze(input)).rejects.toMatchObject({
    status: 503,
    code: 'ai_unavailable',
  });
  expect(send).toHaveBeenCalledTimes(2);
});

it('throws ai_unavailable when the provider denies access', async () => {
  const denied = () => {
    throw Object.assign(new Error('denied'), { name: 'AccessDeniedException' });
  };
  const { logger, analyzer } = setup([denied, denied]);
  await expect(analyzer.analyze(input)).rejects.toMatchObject({ code: 'ai_unavailable' });
  expect(logger.warn).toHaveBeenCalledWith({ modelId: 'model-x', error: 'AccessDeniedException' });
});

it('logs usage without resume text', async () => {
  const { logger, analyzer } = setup([() => toolResponse(feedback)]);
  await analyzer.analyze(input);
  expect(logger.info).toHaveBeenCalledWith({
    modelId: 'model-x',
    inputTokens: 100,
    outputTokens: 50,
    latencyMs: expect.any(Number) as number,
  });
  expect(JSON.stringify([logger.info.mock.calls, logger.warn.mock.calls])).not.toContain(
    secretResume,
  );
});

it('logs usage for an attempt that fails validation', async () => {
  const { logger, analyzer } = setup([
    () => toolResponse({ ...feedback, score: 140 }),
    () => toolResponse(feedback),
  ]);
  await analyzer.analyze(input);
  expect(logger.info).toHaveBeenCalledTimes(2);
});

it('accepts and normalizes output that omits nullable fields', async () => {
  const bare = { id: 's1', priority: 'high', title: 'T', body: 'B' };
  const { analyzer } = setup([
    () => toolResponse({ score: 70, verdict: 'v', suggestions: [bare], gaps: [] }),
  ]);
  const result = await analyzer.analyze(input);
  expect(result.suggestions[0]).toMatchObject({ quote: null, rewrite: null });
  expect(result.jobMatch).toBeNull();
});

it('retries when the priority is not allowed', async () => {
  const urgent = { ...feedback, suggestions: [{ ...feedback.suggestions[0], priority: 'urgent' }] };
  const { send, analyzer } = setup([() => toolResponse(urgent), () => toolResponse(feedback)]);
  await analyzer.analyze(input);
  expect(send).toHaveBeenCalledTimes(2);
});

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  BedrockRuntimeClient,
  type ConverseCommand,
  type ConverseCommandOutput,
} from '@aws-sdk/client-bedrock-runtime';
import { groundFeedback, modelFeedbackSchema } from '../../src/ai-tools/domain/resume-feedback';
import type { BedrockRuntime } from '../../src/ai-tools/interfaces/bedrock-runtime';
import type {
  CareerContext,
  ResumeFeedback,
  ResumeInput,
} from '../../src/ai-tools/interfaces/resume-analyzer';
import { BedrockResumeAnalyzer } from '../../src/ai-tools/services/bedrock-resume-analyzer';
import { careers } from './careers';

interface ModelSpec {
  id: string;
  label: string;
  inPerMillion: number;
  outPerMillion: number;
}

interface CaseSpec {
  name: string;
  resume: string;
  career: CareerContext;
  job: string | null;
}

interface SendRecord {
  inputTokens: number;
  outputTokens: number;
  valid: boolean;
}

interface CaseResult {
  feedback: ResumeFeedback | null;
  grounded: ResumeFeedback | null;
  unavailable: boolean;
  sends: SendRecord[];
  latencyMs: number;
  quotes: number;
  literalQuotes: number;
  suggestions: number;
  keptQuotes: number;
  stageIds: number;
  validStageIds: number;
  novelTerms: string[];
}

const models: ModelSpec[] = [
  { id: 'us.amazon.nova-pro-v1:0', label: 'Nova Pro', inPerMillion: 0.8, outPerMillion: 3.2 },
  { id: 'amazon.nova-lite-v1:0', label: 'Nova Lite', inPerMillion: 0.06, outPerMillion: 0.24 },
  {
    id: 'us.amazon.nova-2-lite-v1:0',
    label: 'Nova 2 Lite',
    inPerMillion: 0.33,
    outPerMillion: 2.75,
  },
  {
    id: 'mistral.mistral-large-3-675b-instruct',
    label: 'Mistral Large 3',
    inPerMillion: 0.5,
    outPerMillion: 1.5,
  },
  {
    id: 'meta.llama3-3-70b-instruct-v1:0',
    label: 'Llama 3.3 70B',
    inPerMillion: 0.72,
    outPerMillion: 0.72,
  },
  {
    id: 'qwen.qwen3-235b-a22b-2507-v1:0',
    label: 'Qwen3 235B',
    inPerMillion: 0.22,
    outPerMillion: 0.88,
  },
  { id: 'deepseek.v3.2', label: 'DeepSeek V3.2', inPerMillion: 0.62, outPerMillion: 1.85 },
  {
    id: 'openai.gpt-oss-120b-1:0',
    label: 'gpt-oss-120b',
    inPerMillion: 0.15,
    outPerMillion: 0.6,
  },
];

const spendCapUsd = 2;
const here = __dirname;
const client = new BedrockRuntimeClient({ region: 'us-east-2' });
const silentLogger = { info: () => undefined, warn: () => undefined };

async function read(...parts: string[]): Promise<string> {
  return readFile(join(here, 'fixtures', ...parts), 'utf8');
}

async function loadCases(): Promise<CaseSpec[]> {
  const files: [string, keyof typeof careers, string | null][] = [
    ['backend-transicao', 'backend', 'analista-backend-junior'],
    ['backend-estagio', 'backend', null],
    ['frontend-iniciante', 'frontend', 'front-end-junior'],
    ['frontend-sem-numeros', 'frontend', null],
    ['dados-ia', 'dados', null],
    ['cloud-sysadmin', 'cloud', null],
    ['ciberseguranca', 'seguranca', null],
    ['analise-dados-sem-secoes', 'analise', 'analista-dados-junior'],
  ];
  const cases: CaseSpec[] = [];
  for (const [file, careerKey, job] of files) {
    const resume = await read(`${file}.md`);
    cases.push({ name: file, resume, career: careers[careerKey], job: null });
    if (job !== null) {
      cases.push({
        name: `${file}+vaga`,
        resume,
        career: careers[careerKey],
        job: await read('vagas', `${job}.md`),
      });
    }
  }
  return cases;
}

function novelTermsIn(rewrites: string[], source: string): string[] {
  const haystack = normalize(source);
  const found = new Set<string>();
  for (const rewrite of rewrites) {
    const terms =
      rewrite.match(/[\p{L}\p{N}.#+/-]*\d[\p{L}\p{N}.%+/-]*|\b\p{Lu}[\p{L}\p{N}.#+]{2,}/gu) ?? [];
    for (const term of terms) {
      if (!haystack.includes(normalize(term))) found.add(term);
    }
  }
  return [...found];
}

function cost(model: ModelSpec, inputTokens: number, outputTokens: number): number {
  return (inputTokens * model.inPerMillion + outputTokens * model.outPerMillion) / 1_000_000;
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function mean(values: number[]): number {
  return values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)] ?? 0;
}

function percent(part: number, total: number): string {
  return total === 0 ? 'n/a' : `${((part / total) * 100).toFixed(0)}%`;
}

class SpendTracker {
  total = 0;

  add(amount: number): void {
    this.total += amount;
    if (this.total > spendCapUsd) {
      throw new Error(`Spend cap exceeded: US$ ${this.total.toFixed(4)}`);
    }
  }
}

async function runCase(model: ModelSpec, spec: CaseSpec, spend: SpendTracker): Promise<CaseResult> {
  const sends: SendRecord[] = [];
  const instrumented = {
    send: async (
      command: ConverseCommand,
      options?: { abortSignal?: AbortSignal },
    ): Promise<ConverseCommandOutput> => {
      const response = await client.send(command, options);
      const toolUse = response.output?.message?.content?.find((block) => block.toolUse)?.toolUse;
      const valid = modelFeedbackSchema.safeParse(toolUse?.input).success;
      const record = {
        inputTokens: response.usage?.inputTokens ?? 0,
        outputTokens: response.usage?.outputTokens ?? 0,
        valid,
      };
      sends.push(record);
      spend.add(cost(model, record.inputTokens, record.outputTokens));
      return response;
    },
  };
  const runtime = instrumented as unknown as BedrockRuntime;
  const analyzer = new BedrockResumeAnalyzer(
    runtime,
    { modelId: model.id, timeoutMs: 90_000 },
    silentLogger,
  );
  const input: ResumeInput = {
    resumeText: spec.resume,
    linkedinText: null,
    github: null,
    career: spec.career,
    jobDescription: spec.job,
  };
  const startedAt = Date.now();
  let feedback: ResumeFeedback | null = null;
  let unavailable = false;
  try {
    feedback = await analyzer.analyze(input);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Spend cap')) throw error;
    unavailable = true;
  }
  const latencyMs = Date.now() - startedAt;
  const stageIds = new Set(spec.career.stages.map((stage) => stage.id));
  const grounded =
    feedback === null
      ? null
      : groundFeedback(feedback, { resumeText: spec.resume, linkedinText: null, stageIds });
  const haystack = normalize(spec.resume);
  const quoted = feedback?.suggestions.filter((item) => item.quote !== null) ?? [];
  const gaps = feedback?.gaps.filter((gap) => gap.stageId !== null) ?? [];
  return {
    feedback,
    grounded,
    unavailable,
    sends,
    latencyMs,
    quotes: quoted.length,
    literalQuotes: quoted.filter((item) => haystack.includes(normalize(item.quote ?? ''))).length,
    suggestions: feedback?.suggestions.length ?? 0,
    keptQuotes: grounded?.suggestions.filter((item) => item.quote !== null).length ?? 0,
    stageIds: gaps.length,
    validStageIds: gaps.filter((gap) => stageIds.has(gap.stageId ?? '')).length,
    novelTerms: novelTermsIn(
      (feedback?.suggestions ?? []).flatMap((item) =>
        item.rewrite === null ? [] : [item.rewrite],
      ),
      `${spec.resume}\n${spec.job ?? ''}`,
    ),
  };
}

interface Summary {
  model: ModelSpec;
  meanScore: number;
  groundedBefore: string;
  keptAfter: string;
  validStages: string;
  invalidOutputs: number;
  retries: number;
  unavailable: number;
  novelTerms: number;
  meanIn: number;
  meanOut: number;
  meanCost: number;
  p50: number;
  p95: number;
  totalCost: number;
}

function summarize(model: ModelSpec, results: CaseResult[]): Summary {
  const sends = results.flatMap((result) => result.sends);
  const totalCost = sends.reduce(
    (sum, send) => sum + cost(model, send.inputTokens, send.outputTokens),
    0,
  );
  const sum = (pick: (result: CaseResult) => number): number =>
    results.reduce((total, result) => total + pick(result), 0);
  return {
    model,
    meanScore: mean(results.flatMap((result) => (result.feedback ? [result.feedback.score] : []))),
    groundedBefore: percent(
      sum((r) => r.literalQuotes),
      sum((r) => r.quotes),
    ),
    keptAfter: percent(
      sum((r) => r.keptQuotes),
      sum((r) => r.suggestions),
    ),
    validStages: percent(
      sum((r) => r.validStageIds),
      sum((r) => r.stageIds),
    ),
    invalidOutputs: sends.filter((send) => !send.valid).length,
    retries: sends.length - results.length,
    unavailable: results.filter((result) => result.unavailable).length,
    novelTerms: sum((r) => r.novelTerms.length),
    meanIn: mean(sends.map((send) => send.inputTokens)),
    meanOut: mean(sends.map((send) => send.outputTokens)),
    meanCost: results.length === 0 ? 0 : totalCost / results.length,
    p50: percentile(
      results.map((result) => result.latencyMs),
      0.5,
    ),
    p95: percentile(
      results.map((result) => result.latencyMs),
      0.95,
    ),
    totalCost,
  };
}

function summaryTable(summaries: Summary[]): string {
  const header =
    '| Modelo | Nota média | Quote literal (antes) | Quote mantida (depois) | stageId válido | Saídas inválidas | Retentativas | AiUnavailable | Termos novos em rewrite | Tokens in/out | Custo médio | p50 / p95 |';
  const divider = '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |';
  const rows = summaries.map(
    (s) =>
      `| ${s.model.label} | ${s.meanScore.toFixed(1)} | ${s.groundedBefore} | ${s.keptAfter} | ${s.validStages} | ${s.invalidOutputs} | ${s.retries} | ${s.unavailable} | ${s.novelTerms} | ${s.meanIn.toFixed(0)} / ${s.meanOut.toFixed(0)} | US$ ${s.meanCost.toFixed(5)} | ${(s.p50 / 1000).toFixed(1)}s / ${(s.p95 / 1000).toFixed(1)}s |`,
  );
  return [header, divider, ...rows].join('\n');
}

function caseSection(spec: CaseSpec, perModel: { model: ModelSpec; result: CaseResult }[]): string {
  const blocks = perModel.map(({ model, result }) => {
    const body = result.grounded
      ? JSON.stringify({ raw: result.feedback, grounded: result.grounded }, null, 2)
      : 'AiUnavailable';
    const novel = result.novelTerms.length > 0 ? result.novelTerms.join(', ') : 'nenhum';
    return `#### ${model.label}\n\nTermos novos em rewrite (heurística): ${novel}\n\n\`\`\`json\n${body}\n\`\`\``;
  });
  return `### ${spec.name}\n\nCarreira: ${spec.career.name}${spec.job ? ' (com vaga)' : ''}\n\n${blocks.join('\n\n')}`;
}

async function main(): Promise<void> {
  const available = process.argv.slice(2);
  const active = models.filter((model) => available.length === 0 || available.includes(model.id));
  const cases = await loadCases();
  const spend = new SpendTracker();
  const results = new Map<string, CaseResult[]>();
  for (const model of active) {
    const modelResults: CaseResult[] = [];
    for (const spec of cases) {
      const result = await runCase(model, spec, spend);
      modelResults.push(result);
      console.log(
        `${model.label} ${spec.name}: score=${result.feedback?.score ?? 'n/a'} ${result.latencyMs}ms spend=US$ ${spend.total.toFixed(4)}`,
      );
    }
    results.set(model.id, modelResults);
  }
  const summaries = active.map((model) => summarize(model, results.get(model.id) ?? []));
  const table = summaryTable(summaries);
  const date = new Date().toISOString().slice(0, 10);
  const sections = cases.map((spec, index) =>
    caseSection(
      spec,
      active.flatMap((model) => {
        const result = results.get(model.id)?.[index];
        return result ? [{ model, result }] : [];
      }),
    ),
  );
  const document = [
    `# Avaliação de modelos de currículo (${date})`,
    `Gasto total estimado: US$ ${spend.total.toFixed(4)}`,
    '## Resumo',
    table,
    '## Casos',
    ...sections,
  ].join('\n\n');
  const dir = join(here, 'results');
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, `${date}.md`), `${document}\n`);
  console.log(`\n${table}\n\nTotal spend: US$ ${spend.total.toFixed(4)}`);
}

void main();

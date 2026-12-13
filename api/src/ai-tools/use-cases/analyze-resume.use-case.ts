import { Inject, Injectable } from '@nestjs/common';
import { PlanUsage } from '../../billing';
import {
  ConflictError,
  PayloadTooLargeError,
  UnprocessableError,
  ValidationError,
} from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { newId } from '../../common/ids';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { FeatureFlags } from '../../settings';
import { Trails } from '../../trail';
import { atsChecks } from '../domain/ats-checks';
import { resumeAnalysisView } from '../domain/resume-analysis-view';
import { groundFeedback } from '../domain/resume-feedback';
import { githubSchema, type ResumeAnalysisView } from '../dtos/ai-tools.dto';
import { InFlightAnalyses } from '../in-flight-analyses';
import { PDF_TEXT_EXTRACTOR, type PdfTextExtractor } from '../interfaces/pdf-text-extractor';
import {
  RESUME_ANALYSIS_REPOSITORY,
  type ResumeAnalysisRecord,
  type ResumeAnalysisRepository,
} from '../interfaces/resume-analysis.repository';
import { RESUME_ANALYZER, type ResumeAnalyzer } from '../interfaces/resume-analyzer';
import type { ResumeUpload } from '../resume-upload';

function unreadable(): UnprocessableError {
  return new UnprocessableError('resume_unreadable', 'Could not read the resume');
}

function capped(text: string): string {
  if (text.length > productRules.aiTextMaxChars) {
    throw new PayloadTooLargeError(
      'text_too_large',
      `Text larger than ${productRules.aiTextMaxChars} characters`,
    );
  }
  return text;
}

function parseGithub(github: string | null): string | null {
  const result = githubSchema.safeParse(github);
  if (!result.success) throw new ValidationError(result.error.issues);
  return result.data;
}

@Injectable()
export class AnalyzeResumeUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(FeatureFlags) private readonly flags: Pick<FeatureFlags, 'require'>,
    @Inject(PlanUsage) private readonly planUsage: PlanUsage,
    @Inject(Trails) private readonly trails: Trails,
    @Inject(PDF_TEXT_EXTRACTOR) private readonly extractor: PdfTextExtractor,
    @Inject(RESUME_ANALYZER) private readonly analyzer: ResumeAnalyzer,
    @Inject(RESUME_ANALYSIS_REPOSITORY) private readonly analyses: ResumeAnalysisRepository,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(InFlightAnalyses) private readonly inFlight: InFlightAnalyses,
  ) {}

  async execute(userId: string, upload: ResumeUpload): Promise<ResumeAnalysisView> {
    if (!this.inFlight.tryAcquire(userId)) {
      throw new ConflictError('analysis_in_progress', 'An analysis is already running');
    }
    try {
      return await this.analyze(userId, upload);
    } finally {
      this.inFlight.release(userId);
    }
  }

  private async analyze(userId: string, upload: ResumeUpload): Promise<ResumeAnalysisView> {
    const at = this.clock.now();
    const { career, previousScore } = await this.database.transaction(async (tx) => {
      await this.flags.require(tx, 'resume_analysis');
      await this.planUsage.ensureAvailable(tx, userId, 'resume', at);
      const loaded = await this.trails.require(tx, userId);
      const previous = await this.analyses.previousComparable(tx, {
        userId,
        careerId: loaded.career.id,
        withJobDescription: upload.jobDescription !== null,
        before: at,
      });
      const stages = loaded.state.stages.map(({ stage, done }) => ({
        id: stage.id,
        title: stage.title,
        description: stage.description,
        done,
      }));
      return {
        career: {
          careerId: loaded.career.id,
          name: loaded.career.name,
          summary: loaded.career.summary,
          dayToDay: loaded.career.dayToDay,
          stages,
        },
        previousScore: previous?.score ?? null,
      };
    });
    const github = parseGithub(upload.github);
    const resumeText = capped(upload.file ? await this.read(upload.file) : (upload.text ?? ''));
    if (resumeText.trim().length < productRules.aiResumeMinTextLength) throw unreadable();
    const linkedinRaw = upload.linkedinFile
      ? await this.read(upload.linkedinFile)
      : upload.linkedinText;
    const linkedinText = linkedinRaw === null ? null : capped(linkedinRaw);
    const feedback = groundFeedback(
      await this.analyzer.analyze({
        resumeText,
        linkedinText,
        github,
        career,
        jobDescription: upload.jobDescription,
      }),
      { resumeText, linkedinText, stageIds: new Set(career.stages.map((stage) => stage.id)) },
    );
    const record: ResumeAnalysisRecord = {
      id: newId(),
      userId,
      score: feedback.score,
      suggestions: feedback.suggestions.map((suggestion, index) => ({
        ...suggestion,
        id: `s${index + 1}`,
      })),
      verdict: feedback.verdict,
      gaps: feedback.gaps,
      jobMatch: upload.jobDescription === null ? null : feedback.jobMatch,
      atsChecks: atsChecks(resumeText),
      modelId: this.analyzer.modelId,
      careerId: career.careerId,
      withJobDescription: upload.jobDescription !== null,
      createdAt: at,
    };
    await this.database.transaction(async (tx) => {
      await this.planUsage.consume(tx, userId, 'resume', at);
      await this.analyses.create(tx, record);
    });
    return resumeAnalysisView(record, previousScore);
  }

  private async read(pdf: Buffer): Promise<string> {
    const text = await this.extractor.extract(pdf);
    if (text === null) throw unreadable();
    return text;
  }
}

import { albumPtBr } from '@/features/album/i18n/pt-br';
import { authPtBr } from '@/features/auth/i18n/pt-br';
import { editalPtBr } from '@/features/edital/i18n/pt-br';
import { communityPtBr } from '@/features/community/i18n/pt-br';
import { statesPtBr } from '@/features/general-states/i18n/pt-br';
import { legalPtBr } from '@/features/legal/i18n/pt-br';
import { marketingPtBr } from '@/features/marketing/i18n/pt-br';
import { portfolioPtBr } from '@/features/portfolio/i18n/pt-br';
import { mentorshipPtBr } from '@/features/mentorship/i18n/pt-br';
import { methodologyPtBr } from '@/features/methodology/i18n/pt-br';
import { onboardingPtBr } from '@/features/onboarding/i18n/pt-br';
import { profilePtBr } from '@/features/profile/i18n/pt-br';
import { progressPtBr } from '@/features/progress/i18n/pt-br';
import { rankingPtBr } from '@/features/ranking/i18n/pt-br';
import { projectLabPtBr } from '@/features/project-lab/i18n/pt-br';
import { simuladoPtBr } from '@/features/simulado/i18n/pt-br';
import { shellPtBr } from '@/features/shell/i18n/pt-br';
import { taskPtBr } from '@/features/task/i18n/pt-br';
import { trailPtBr } from '@/features/trail/i18n/pt-br';
import { writingLabPtBr } from '@/features/writing-lab/i18n/pt-br';
import { installPtBr } from '@/features/install/i18n/pt-br';
import { commonPtBr } from '@/shared/i18n/locales/pt-br';

export const appResources = {
  'pt-BR': {
    common: commonPtBr,
    auth: authPtBr,
    shell: shellPtBr,
    trail: trailPtBr,
    task: taskPtBr,
    ranking: rankingPtBr,
    progress: progressPtBr,
    profile: profilePtBr,
    album: albumPtBr,
    community: communityPtBr,
    onboarding: onboardingPtBr,
    mentorship: mentorshipPtBr,
    legal: legalPtBr,
    marketing: marketingPtBr,
    portfolio: portfolioPtBr,
    states: statesPtBr,
    writingLab: writingLabPtBr,
    edital: editalPtBr,
    projectLab: projectLabPtBr,
    simulado: simuladoPtBr,
    methodology: methodologyPtBr,
    install: installPtBr,
  },
} as const;

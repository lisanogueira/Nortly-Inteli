import { authPtBr } from '@admin/features/auth';
import { adminPtBr } from '@admin/features/shell';
import { mentorsPtBr } from '@admin/features/mentors';
import { trailsPtBr } from '@admin/features/trails';
import { moderationPtBr } from '@admin/features/moderation';
import { usersPtBr } from '@admin/features/users';
import { overviewPtBr } from '@admin/features/overview';
import { settingsPtBr } from '@admin/features/settings';
import { teamPtBr } from '@admin/features/team';
export const resources = {
  'pt-BR': {
    admin: adminPtBr,
    adminAuth: authPtBr,
    adminMentors: mentorsPtBr,
    adminTrails: trailsPtBr,
    adminModeration: moderationPtBr,
    adminUsers: usersPtBr,
    adminOverview: overviewPtBr,
    adminSettings: settingsPtBr,
    adminTeam: teamPtBr,
  },
};

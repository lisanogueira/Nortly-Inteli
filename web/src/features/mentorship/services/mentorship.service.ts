import { http } from '@/shared/lib/http';
import type {
  ApplicationInput,
  MentorTrailState,
  MentorshipState,
  TrailInput,
} from '../interfaces/mentorship.interface';
import { mentorTrailStateSchema, mentorshipStateSchema } from '../schemas/mentorship.schema';

export const mentorshipService = {
  async state(): Promise<MentorshipState> {
    const { data } = await http.get<unknown>('/mentorship');
    return mentorshipStateSchema.parse(data);
  },
  async connectLinkedin(): Promise<MentorshipState> {
    const { data } = await http.post<unknown>('/mentorship/linkedin');
    return mentorshipStateSchema.parse(data);
  },
  async apply(input: ApplicationInput): Promise<MentorshipState> {
    const { data } = await http.post<unknown>('/mentorship/application', input);
    return mentorshipStateSchema.parse(data);
  },
  async updateBio(bio: string): Promise<MentorshipState> {
    const { data } = await http.patch<unknown>('/profile/mentor-bio', { bio });
    return mentorshipStateSchema.parse(data);
  },
  async trail(): Promise<MentorTrailState> {
    const { data } = await http.get<unknown>('/mentorship/trail');
    return mentorTrailStateSchema.parse(data);
  },
  async submitTrail(input: TrailInput): Promise<MentorTrailState> {
    const { data } = await http.post<unknown>('/mentorship/trail', input);
    return mentorTrailStateSchema.parse(data);
  },
};

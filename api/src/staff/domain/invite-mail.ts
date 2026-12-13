import type { StaffRole } from '../../common/staff-principal';

export interface InviteMail {
  to: string;
  subject: string;
  text: string;
}

const roleLabels: Record<StaffRole, string> = {
  founder: 'Fundador',
  reviewer: 'Revisor',
};

export interface InviteMailInput {
  email: string;
  role: StaffRole;
  acceptUrl: string;
  validHours: number;
}

export function inviteMail(input: InviteMailInput): InviteMail {
  return {
    to: input.email,
    subject: 'Convite para a equipe do Nortly',
    text: [
      `Você foi convidado para o painel administrativo do Nortly como ${roleLabels[input.role]}.`,
      '',
      `Entre com a conta Google deste e-mail para aceitar. O convite vale por ${input.validHours} horas:`,
      input.acceptUrl,
      '',
      'Se você não esperava este convite, ignore esta mensagem.',
    ].join('\n'),
  };
}

export function inviteAcceptUrl(adminUrl: string, token: string): string {
  const url = new URL('/convite', adminUrl);
  url.searchParams.set('token', token);
  return url.toString();
}

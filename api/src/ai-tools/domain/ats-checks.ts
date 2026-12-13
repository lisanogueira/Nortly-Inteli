type AtsCheckId = 'email' | 'phone' | 'sections' | 'length';

const emailPattern = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const phonePattern = /(?:\+?55[\s-]*)?(?:\(?\d{2}\)?[\s-]*)?9?\d{4}[\s-]?\d{4}/g;
const sectionNames = ['experiencia', 'formacao', 'projetos', 'habilidades'];
const minSections = 3;
const minWords = 150;
const maxWords = 1200;

const messages: Record<AtsCheckId, { ok: string; fail: string }> = {
  email: {
    ok: 'E-mail de contato encontrado.',
    fail: 'Não encontramos um e-mail de contato no currículo.',
  },
  phone: {
    ok: 'Telefone de contato encontrado.',
    fail: 'Não encontramos um telefone de contato no currículo.',
  },
  sections: {
    ok: 'As seções principais estão presentes.',
    fail: 'Inclua pelo menos três seções: experiência, formação, projetos e habilidades.',
  },
  length: {
    ok: 'O tamanho do currículo está adequado.',
    fail: 'O currículo deve ter entre 150 e 1.200 palavras.',
  },
};

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

function hasBrazilianPhone(text: string): boolean {
  return (text.match(phonePattern) ?? []).some((candidate) => {
    const digits = candidate.replace(/\D/g, '').length;
    return digits >= 10 && digits <= 13;
  });
}

function countWords(text: string): number {
  return text.split(/\s+/).filter((word) => word.length > 0).length;
}

function check(id: AtsCheckId, ok: boolean) {
  return { id, ok, message: ok ? messages[id].ok : messages[id].fail };
}

export function atsChecks(text: string) {
  const normalized = normalize(text);
  const sections = sectionNames.filter((name) => normalized.includes(name)).length;
  const words = countWords(text);
  return [
    check('email', emailPattern.test(text)),
    check('phone', hasBrazilianPhone(text)),
    check('sections', sections >= minSections),
    check('length', words >= minWords && words <= maxWords),
  ];
}

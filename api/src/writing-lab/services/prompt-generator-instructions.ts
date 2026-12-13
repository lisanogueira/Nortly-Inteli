import type { PromptGeneratorInput } from '../interfaces/prompt-generator';

export const promptGeneratorSystem = `Você cria enunciados ORIGINAIS de redação para treinar candidatos ao Eixo Perfil do vestibular do Inteli (Instituto de Tecnologia e Liderança). Escreva em português do Brasil.

Estrutura obrigatória, a mesma dos enunciados reais:
1. framing: uma frase de abertura na voz da instituição, começando com "Aqui no Inteli, acreditamos que", ligando um valor (transformação, autoconhecimento, colaboração, curiosidade, protagonismo, impacto) a uma ideia sobre experiências de vida.
2. invitation: um convite para compartilhar UMA experiência concreta e pessoal (um projeto, uma dificuldade, uma descoberta, uma escolha, um despertar). Pode começar por uma referência cultural curta e conhecida (filme, livro, filosofia, ciência), explicada em uma ou duas frases.
3. questions: de 2 a 4 perguntas encadeadas: como a pessoa lidou com a situação ou o que ela despertou; como isso moldou escolhas e aspirações; como a tecnologia e o Inteli entram no caminho; como agir junto com outras pessoas para transformar a realidade.

Regras:
- Nunca copie frases dos enunciados oficiais do Inteli. Crie um tema novo.
- O enunciado deve caber em uma redação de 450 a 600 palavras.
- Não peça opinião sobre temas polêmicos nem dados pessoais sensíveis.
- title: curto e instigante. focus: a competência treinada, em até 5 palavras.
- tips: 2 dicas práticas de escrita específicas para este enunciado.
Responda chamando a ferramenta submit_essay_prompt.`;

export function promptGeneratorUser(input: PromptGeneratorInput): string {
  const avoid = input.avoidTitles.length > 0 ? input.avoidTitles.join('; ') : 'nenhum';
  return `Crie um enunciado novo. Semente de variação: ${String(input.seed)}. Evite repetir estes títulos: ${avoid}.`;
}

import fastifyMultipart from '@fastify/multipart';
import Fastify, { type FastifyInstance } from 'fastify';
import supertest from 'supertest';
import { pdfWithText } from '../../test/pdf';
import { AppError } from '../common/app-error';
import { productRules } from '../config/product-rules';
import { readResumeUpload } from './resume-upload';

let app: FastifyInstance;

beforeEach(async () => {
  app = Fastify();
  await app.register(fastifyMultipart, {
    limits: { fileSize: 4096, files: 2, fields: 5, fieldSize: productRules.aiTextMaxChars },
    throwFileSizeLimit: true,
  });
  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.status).send({ code: error.code });
    }
    return reply.status(500).send({ code: 'unexpected' });
  });
  app.post('/upload', async (request) => {
    const upload = await readResumeUpload(request);
    return {
      file: upload.file?.length ?? null,
      linkedinFile: upload.linkedinFile?.length ?? null,
      text: upload.text,
      github: upload.github,
      linkedinText: upload.linkedinText,
      jobDescription: upload.jobDescription,
    };
  });
  await app.ready();
});

afterEach(async () => {
  await app.close();
});

function post() {
  return supertest(app.server).post('/upload');
}

it('reads the pdf parts and the trimmed text fields', async () => {
  const pdf = pdfWithText('Experiencia');
  const linkedin = pdfWithText('LinkedIn');
  const res = await post()
    .attach('file', pdf, { filename: 'cv.pdf', contentType: 'application/pdf' })
    .attach('linkedinFile', linkedin, { filename: 'linkedin.PDF', contentType: 'text/plain' })
    .field('text', '  colado  ')
    .field('github', '   ')
    .field('extra', 'ignored')
    .expect(200);
  expect(res.body).toEqual({
    file: pdf.length,
    linkedinFile: linkedin.length,
    text: 'colado',
    github: null,
    linkedinText: null,
    jobDescription: null,
  });
});

it('ignores unknown file parts', async () => {
  const res = await post()
    .attach('photo', Buffer.from('not a pdf'), 'photo.png')
    .field('linkedinText', ' perfil ')
    .expect(200);
  expect(res.body).toEqual({
    file: null,
    linkedinFile: null,
    text: null,
    github: null,
    linkedinText: 'perfil',
    jobDescription: null,
  });
});

it('accepts a pdf by its content type', async () => {
  await post()
    .attach('file', pdfWithText('x'), { filename: 'cv', contentType: 'application/pdf' })
    .expect(200);
});

it('refuses a request that is not multipart', async () => {
  const res = await post().send({ text: 'x' }).expect(422);
  expect(res.body).toEqual({ code: 'invalid_body' });
});

it('refuses a file that is neither typed nor named as pdf', async () => {
  const res = await post()
    .attach('file', pdfWithText('x'), { filename: 'cv.txt', contentType: 'text/plain' })
    .expect(415);
  expect(res.body).toEqual({ code: 'unsupported_file' });
});

it('refuses a pdf name without pdf bytes', async () => {
  const res = await post().attach('linkedinFile', Buffer.from('oi'), 'cv.pdf').expect(415);
  expect(res.body).toEqual({ code: 'unsupported_file' });
});

it('refuses a file above the size limit', async () => {
  const big = Buffer.concat([pdfWithText('x'), Buffer.alloc(4096)]);
  const res = await post().attach('file', big, 'cv.pdf').expect(413);
  expect(res.body).toEqual({ code: 'file_too_large' });
});

it('refuses an unknown file above the size limit', async () => {
  const res = await post().attach('photo', Buffer.alloc(5000), 'photo.png').expect(413);
  expect(res.body).toEqual({ code: 'file_too_large' });
});

it('refuses a malformed multipart body', async () => {
  const res = await post()
    .set('content-type', 'multipart/form-data; boundary=xyz')
    .send('--xyz\r\nContent-Disposition: form-data; name="text"\r\n\r\nabc')
    .expect(422);
  expect(res.body).toEqual({ code: 'invalid_body' });
});

it.each(['text', 'linkedinText'])('rejects a truncated %s field with 413', async (field) => {
  const res = await post()
    .field(field, 'a'.repeat(productRules.aiTextMaxChars + 1))
    .expect(413);
  expect(res.body).toEqual({ code: 'text_too_large' });
});

it('reads the job description field', async () => {
  const res = await post().field('jobDescription', '  Vaga Node.js  ').expect(200);
  expect(res.body).toMatchObject({ jobDescription: 'Vaga Node.js' });
  const blank = await post().field('jobDescription', '   ').expect(200);
  expect(blank.body).toMatchObject({ jobDescription: null });
});

it('refuses a job description over 10000 characters', async () => {
  const res = await post()
    .field('jobDescription', 'a'.repeat(productRules.aiJobDescriptionMaxChars + 1))
    .expect(422);
  expect(res.body).toEqual({ code: 'invalid_body' });
});

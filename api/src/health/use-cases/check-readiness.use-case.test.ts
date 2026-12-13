import { AppError } from '../../common/app-error';
import { CheckReadinessUseCase } from './check-readiness.use-case';

it('reports ready when the database answers', async () => {
  const useCase = new CheckReadinessUseCase({ ping: () => Promise.resolve() });

  await expect(useCase.execute()).resolves.toEqual({ status: 'ready' });
});

it('fails with 503 not_ready when the database does not answer', async () => {
  const useCase = new CheckReadinessUseCase({
    ping: () => Promise.reject(new Error('connect ECONNREFUSED')),
  });

  await expect(useCase.execute()).rejects.toMatchObject({
    constructor: AppError,
    status: 503,
    code: 'not_ready',
  });
});

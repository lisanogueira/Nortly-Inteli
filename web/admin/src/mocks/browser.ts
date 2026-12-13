import { setupWorker } from 'msw/browser';
import { authHandlers } from './auth.handlers';
import { contentHandlers } from './content.handlers';
import { operationsHandlers } from './operations.handlers';
import { controlHandlers } from './control.handlers';
import { catalogHandlers } from './catalog.handlers';
export async function startMocking() {
  const worker = setupWorker(
    ...authHandlers,
    ...contentHandlers,
    ...catalogHandlers,
    ...operationsHandlers,
    ...controlHandlers,
  );
  await worker.start({
    onUnhandledRequest(request, print) {
      if (new URL(request.url).pathname.startsWith('/__admin/')) print.error();
    },
  });
}

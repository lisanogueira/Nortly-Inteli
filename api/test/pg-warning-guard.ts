const concurrentQueryMessage =
  'Calling client.query() when the client is already executing a query';

const concurrentQueryWarnings: string[] = [];

process.on('warning', (warning) => {
  if (warning.message.includes(concurrentQueryMessage)) {
    concurrentQueryWarnings.push(warning.stack ?? warning.message);
  }
});

afterEach(() => {
  const found = concurrentQueryWarnings.splice(0);
  expect(found).toEqual([]);
});

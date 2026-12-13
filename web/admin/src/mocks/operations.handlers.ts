import { casesHandlers } from './cases.handlers';
import { usersHandlers } from './users.handlers';

export const operationsHandlers = [...casesHandlers, ...usersHandlers];

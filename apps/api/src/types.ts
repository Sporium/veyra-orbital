import type { Logger } from './lib/logger';

export type AppEnv = {
  Variables: {
    requestId: string;
    logger: Logger;
  };
  Bindings: {
    incoming?: { socket?: { remoteAddress?: string } };
  };
};

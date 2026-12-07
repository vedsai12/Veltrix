import serverBundle from '../../../../server-build/server.cjs';

const createApp = (serverBundle as any).createApp as () => Promise<any>;
let appPromise: ReturnType<typeof createApp> | undefined;

export default async function handler(req: any, res: any) {
  appPromise ??= createApp();
  const app = await appPromise;
  return app(req, res);
}

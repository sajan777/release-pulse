declare module "custom-env" {
  export interface CustomEnvApi {
    env: (
      envName?: string | boolean,
      dir?: string | null,
      useNodeEnv?: boolean,
      defaultEnvFallback?: boolean,
    ) => CustomEnvApi;
    dotenvConfig: (config?: Record<string, unknown>) => CustomEnvApi;
    config: (config?: Record<string, unknown>) => CustomEnvApi;
  }

  const customEnv: CustomEnvApi;
  export const env: CustomEnvApi["env"];
  export const dotenvConfig: CustomEnvApi["dotenvConfig"];
  export const config: CustomEnvApi["config"];
  export default customEnv;
}

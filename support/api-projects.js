// A feature can select a relative path only. The runner owns the service origin.
export const apiServices = {
  users: 'E2E_USERS_API_URL',
  products: 'E2E_PRODUCTS_API_URL',
};

export function apiProjects(env) {
  return Object.entries(apiServices).map(([service, apiUrlVariable]) => ({
    name: `${service}-api`,
    testMatch: `**/features/${service}/**/*.feature.spec.js`,
    grep: /@api\b/,
    metadata: { apiUrlVariable },
    use: { baseURL: env[apiUrlVariable] },
  }));
}

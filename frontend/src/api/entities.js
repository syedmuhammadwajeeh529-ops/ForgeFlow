import { apiRequest } from '@/api/base44Client';

const entityRoutes = {
  ProjectIdea: '/project-ideas',
  GeneratedIdea: '/generated-ideas',
  SavedProject: '/saved-projects',
  ProjectVersion: '/project-versions',
  FeatureVersion: '/feature-versions',
};

function normalize(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return record;
  const value = { ...record };

  for (const key of ['tech_stack', 'tags']) {
    if (typeof value[key] === 'string') {
      try {
        const parsed = JSON.parse(value[key]);
        value[key] = Array.isArray(parsed) ? parsed : [];
      } catch {
        value[key] = [];
      }
    }
  }

  return value;
}

function rows(result) {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.items)) return result.items;
  if (Array.isArray(result?.ideas)) return result.ideas;
  return [];
}

function createEntityClient(name) {
  const route = entityRoutes[name];
  if (!route) throw new Error(`Unknown ForgeFlow entity: ${name}`);

  return {
    async list(sort = '-created_date', limit = 50) {
      const params = new URLSearchParams({ sort, limit: String(limit) });
      return rows(await apiRequest(`${route}?${params}`)).map(normalize);
    },

    async filter(filters = {}, sort = '-created_date', limit = 50) {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(filters)) {
        if (value !== undefined && value !== null && value !== '') {
          params.set(key, String(value));
        }
      }
      params.set('sort', sort);
      params.set('limit', String(limit));
      return rows(await apiRequest(`${route}?${params}`)).map(normalize);
    },

    async create(data) {
      return normalize(await apiRequest(route, { method: 'POST', body: data }));
    },

    async bulkCreate(items) {
      if (name === 'GeneratedIdea') {
        return rows(await apiRequest(`${route}/bulk`, {
          method: 'POST',
          body: { ideas: items },
        })).map(normalize);
      }
      return Promise.all(items.map((item) => this.create(item)));
    },

    async update(id, data) {
      return normalize(await apiRequest(`${route}/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: data,
      }));
    },

    async delete(id) {
      return apiRequest(`${route}/${encodeURIComponent(id)}`, { method: 'DELETE' });
    },

    async switch(projectId, versionId) {
      if (name !== 'ProjectVersion') {
        throw new Error('Version switching is only available for project versions.');
      }
      return normalize(await apiRequest(`${route}/${encodeURIComponent(projectId)}/current`, {
        method: 'PATCH',
        body: { version_id: versionId },
      }));
    },
  };
}

export const entities = Object.fromEntries(
  Object.keys(entityRoutes).map((name) => [name, createEntityClient(name)])
);

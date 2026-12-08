import { apiRequest } from '@/api/client';

export function generateWithAI({
  prompt,
  response_json_schema,
  add_context_from_internet = false,
}) {
  return apiRequest('/ai/generate', {
    method: 'POST',
    body: { prompt, response_json_schema, add_context_from_internet },
  });
}

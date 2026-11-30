import { apiDelete, apiGet, apiPost, apiPut } from "./client";

// Plans are stored by Team B. Plan shape (the contract we sent them):
// {
//   plan_id, student_id, name,
//   terms: [{ term_id, course_ids: [course_id, ...] }],
//   created_at, updated_at
// }
//
// Until Team B ships /plans, their API answers 404 or 405 for these paths.

const NOT_AVAILABLE = "Saving plans isn’t available yet. Team B’s /plans endpoint isn’t live.";

function endpointMissing(error) {
  return error.status === 404 || error.status === 405;
}

function cleanBody({ student_id, name, terms }) {
  return {
    student_id,
    name: name.trim(),
    terms: terms.map(({ term_id, course_ids }) => ({
      term_id,
      course_ids: [...course_ids],
    })),
  };
}

async function write(request) {
  try {
    return await request();
  } catch (error) {
    if (endpointMissing(error)) throw new Error(NOT_AVAILABLE, { cause: error });
    throw error;
  }
}

// GET /plans?student_id=  (no endpoint yet -> no plans)
export async function listPlans(studentId) {
  try {
    return await apiGet("/plans", { student_id: studentId });
  } catch (error) {
    if (endpointMissing(error)) return [];
    throw error;
  }
}

// GET /plans/{plan_id}
export async function getPlan(planId) {
  try {
    return await apiGet(`/plans/${encodeURIComponent(planId)}`);
  } catch (error) {
    if (endpointMissing(error)) return null;
    throw error;
  }
}

// POST /plans
export function createPlan(plan) {
  return write(() => apiPost("/plans", cleanBody(plan)));
}

// PUT /plans/{plan_id}
export function updatePlan(planId, plan) {
  return write(() => apiPut(`/plans/${encodeURIComponent(planId)}`, cleanBody(plan)));
}

// DELETE /plans/{plan_id}
export function deletePlan(planId) {
  return write(() => apiDelete(`/plans/${encodeURIComponent(planId)}`));
}

import { apiDelete, apiGet, apiPost, apiPut } from "./client";

// Team B's /plans. A plan is one term of courses for one student.
//
//   GET    /plans?student_id=              -> [Plan]
//   GET    /plans/{plan_id}?student_id=    -> Plan
//   POST   /plans       { student_id, term_id, course_ids }  -> Result
//   PUT    /plans/{id}  { student_id, term_id, course_ids }  -> Result
//   DELETE /plans/{plan_id}?student_id=
//
// Plan   = { plan_id, student_id, total_credits,
//            terms: [{ term_id, course_ids, credits, total_credits }] }
// Result = { Success, Message?, student_id, term_id, plan: [course_id] }
//
// POST and PUT run Team B's plan generator: each course is checked against
// prerequisites and offerings, and a course the student can't take is
// replaced (at the same position) by one of its prerequisites they can take.
// plan_id is unique per student only, so student_id is always sent.

// Our shape: { plan_id, student_id, term_id, course_ids, total_credits }
function toPlan(raw) {
  const term = raw.terms?.[0] ?? { term_id: null, course_ids: [] };
  return {
    plan_id: raw.plan_id,
    student_id: raw.student_id,
    term_id: term.term_id,
    course_ids: term.course_ids ?? [],
    total_credits: raw.total_credits ?? 0,
  };
}

// Team B answers 200 with Success: false when it can't build the plan.
function checkResult(result) {
  if (!result?.Success) {
    throw new Error(result?.Message ?? result?.message ?? "Team B couldn’t build this plan.");
  }
  return result;
}

// The courses Team B swapped: [{ from, to }], matched by position.
export function swappedCourses(requested, result) {
  return requested
    .map((from, index) => ({ from, to: result[index] }))
    .filter(({ from, to }) => to !== undefined && from !== to);
}

export async function listPlans(studentId) {
  const plans = await apiGet("/plans", { student_id: studentId });
  return plans.map(toPlan).sort((a, b) => b.plan_id - a.plan_id);
}

export async function getPlan(planId, studentId) {
  try {
    return toPlan(await apiGet(`/plans/${encodeURIComponent(planId)}`, { student_id: studentId }));
  } catch (error) {
    if (error.status === 404 || error.status === 422) return null;
    throw error;
  }
}

// Generates and saves a new plan. Team B doesn't return the new plan_id, so
// it's the student's highest plan_id after saving.
export async function createPlan({ student_id, term_id, course_ids }) {
  const result = checkResult(await apiPost("/plans", { student_id, term_id, course_ids }));
  const plans = await listPlans(student_id);
  return { ...result, plan_id: plans[0]?.plan_id ?? null };
}

export async function updatePlan(planId, { student_id, term_id, course_ids }) {
  return checkResult(
    await apiPut(`/plans/${encodeURIComponent(planId)}`, { student_id, term_id, course_ids })
  );
}

export function deletePlan(planId, studentId) {
  const query = new URLSearchParams({ student_id: studentId });
  return apiDelete(`/plans/${encodeURIComponent(planId)}?${query}`);
}
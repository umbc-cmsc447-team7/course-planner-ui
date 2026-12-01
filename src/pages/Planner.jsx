import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import { getCatalogIndex, getCourses, getPrereqGraph } from "../api/courseAPI";
import { getPlanningTerms, getTerms } from "../api/termAPI";
import { getStudentHistory } from "../api/userAPI";
import { createPlan, getPlan, swappedCourses, updatePlan } from "../api/planAPI";
import { useAuth } from "../auth/AuthContext";
import { existingCredit, summarizeRecord } from "../lib/grades";
import { checkPrereqs } from "../lib/prereqCheck";
import ReasonList from "../components/ReasonList";
import "./Courses.css";
import "./Pages.css";

const NO_EARLIER_TERMS = new Set();

// A plan is one term of courses (Team B's /plans). Saving runs Team B's plan
// generator, which may swap a course the student can't take yet for one of
// its prerequisites.
export default function Planner() {
  const { planId } = useParams();
  const navigate = useNavigate();
  const { studentProfile } = useAuth();
  const studentId = studentProfile?.student_id;

  const [base, setBase] = useState({ loading: true, error: "" });
  const [plan, setPlan] = useState(null); // { term_id, course_ids }
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [swaps, setSwaps] = useState([]);
  const [graphs, setGraphs] = useState(new Map());
  const requestedGraphs = useRef(new Set());
  // True while we move to the plan we just saved, so its notice stays.
  const keepNotice = useRef(false);

  const [search, setSearch] = useState("");
  const [results, setResults] = useState({ courses: [], count: 0 });

  // Catalog, terms, the student's record, and the saved plan (if any).
  useEffect(() => {
    let active = true;

    async function load() {
      setBase({ loading: true, error: "" });
      if (!keepNotice.current) {
        setNotice("");
        setSwaps([]);
      }
      keepNotice.current = false;
      try {
        const [catalog, allTerms, planningTerms, history, saved] = await Promise.all([
          getCatalogIndex(),
          getTerms(),
          getPlanningTerms(),
          getStudentHistory(studentId),
          planId ? getPlan(planId, studentId) : null,
        ]);
        if (!active) return;

        if (planId && !saved) {
          setBase({ loading: false, error: "This plan does not exist." });
          return;
        }

        // Terms a plan can use: ones that haven't started, plus the saved
        // plan's own term so it still shows when that term has started.
        const termOptions = planningTerms.some((t) => t.term_id === saved?.term_id)
          ? planningTerms
          : [...allTerms.filter((t) => t.term_id === saved?.term_id), ...planningTerms];
        const firstRegular = planningTerms.find((t) => !/summer|intersession/i.test(t.term_name));

        setBase({
          loading: false,
          error: "",
          catalog,
          termOptions,
          termName: new Map(allTerms.map((t) => [t.term_id, t.term_name])),
          record: summarizeRecord(history.course_history, history.external_credits),
        });
        setPlan(
          saved
            ? { term_id: saved.term_id, course_ids: saved.course_ids }
            : { term_id: (firstRegular ?? planningTerms[0])?.term_id ?? null, course_ids: [] }
        );
        setDirty(false);
      } catch (error) {
        if (active) setBase({ loading: false, error: error.message || "Unable to load the planner." });
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [planId, studentId]);

  // Course search (reuses the cached catalog).
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      getCourses(search, 0)
        .then((found) => active && setResults(found))
        .catch(() => active && setResults({ courses: [], count: 0 }));
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search]);

  const plannedIds = useMemo(() => new Set(plan?.course_ids ?? []), [plan]);

  // Fetch the prerequisite graph for every planned course once.
  useEffect(() => {
    for (const id of plannedIds) {
      if (requestedGraphs.current.has(id)) continue;
      requestedGraphs.current.add(id);
      getPrereqGraph(id)
        .catch(() => "error")
        .then((graph) => setGraphs((current) => new Map(current).set(id, graph ?? null)));
    }
  }, [plannedIds]);

  function change(updater) {
    setPlan((current) => updater(current));
    setDirty(true);
    setNotice("");
    setSwaps([]);
  }

  function addCourse(courseId) {
    if (plannedIds.has(courseId)) {
      setNotice("That course is already in this plan.");
      return;
    }
    change((current) => ({ ...current, course_ids: [...current.course_ids, courseId] }));
  }

  function removeCourse(courseId) {
    change((current) => ({
      ...current,
      course_ids: current.course_ids.filter((id) => id !== courseId),
    }));
  }

  async function save() {
    if (!plan.term_id) {
      setNotice("Choose a term first.");
      return;
    }
    if (plan.course_ids.length === 0) {
      setNotice("Add at least one course before saving.");
      return;
    }
    setSaving(true);
    setNotice("");
    try {
      const body = { student_id: studentId, term_id: plan.term_id, course_ids: plan.course_ids };
      const result = planId ? await updatePlan(planId, body) : await createPlan(body);

      setSwaps(swappedCourses(plan.course_ids, result.plan));
      // A swapped-in course can already be in the plan; keep it once.
      setPlan({ term_id: result.term_id, course_ids: [...new Set(result.plan)] });
      setDirty(false);
      setNotice("Plan saved.");
      if (!planId && result.plan_id) {
        keepNotice.current = true;
        navigate(`/planner/${result.plan_id}`, { replace: true });
      }
    } catch (error) {
      setNotice(error.message || "Unable to save the plan.");
    } finally {
      setSaving(false);
    }
  }

  if (!studentId) {
    return (
      <section className="courses-page">
        <div className="courses-panel courses-state">
          <h2>No student profile</h2>
          <p>Plans are saved to a student profile, and this account does not have one.</p>
        </div>
      </section>
    );
  }

  if (base.loading) {
    return (
      <section className="courses-page">
        <div className="courses-panel courses-state" role="status">Loading planner…</div>
      </section>
    );
  }

  if (base.error) {
    return (
      <section className="courses-page">
        <Link className="courses-back" to="/saved">← Back to saved plans</Link>
        <div className="courses-panel courses-state" role="alert">
          <h2>We couldn’t open this plan</h2>
          <p>{base.error}</p>
        </div>
      </section>
    );
  }

  const { catalog, termOptions, termName, record } = base;
  const code = (id) => catalog.get(id)?.course_identifier ?? `Course ${id}`;
  const totalCredits = plan.course_ids.reduce((sum, id) => sum + (catalog.get(id)?.credits ?? 0), 0);

  return (
    <section className="courses-page">
      <header className="courses-heading">
        <div>
          <p className="courses-eyebrow">DEGREE PLANNER</p>
          <h1>{planId ? `Plan ${planId}` : "New plan"}</h1>
          <p>
            {termName.get(plan.term_id) ?? "No term"} · {plan.course_ids.length} courses · {totalCredits} credits
          </p>
        </div>
        <div className="planner-save">
          {notice && <span role="status">{notice}</span>}
          {dirty && !notice && <span>Unsaved changes</span>}
          <button className="courses-button" onClick={save} disabled={saving || (!dirty && !!planId)}>
            {saving ? "Generating…" : planId ? "Save changes" : "Generate & save"}
          </button>
        </div>
      </header>

      {swaps.length > 0 && (
        <div className="courses-panel planner-swaps" role="status">
          <strong>The plan generator changed some courses:</strong>
          <ul>
            {swaps.map(({ from, to }) => (
              <li key={from}>
                {code(from)} → {code(to)} (you can’t take {code(from)} yet)
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="planner-layout">
        <div className="planner-terms">
          <section className="courses-panel planner-term">
            <div className="planner-term-heading">
              <label className="courses-sr-only" htmlFor="plan-term">Term</label>
              <select
                id="plan-term"
                value={plan.term_id ?? ""}
                onChange={(event) =>
                  change((current) => ({ ...current, term_id: Number(event.target.value) }))
                }
              >
                {termOptions.length === 0 && <option value="">No terms available</option>}
                {termOptions.map((t) => (
                  <option key={t.term_id} value={t.term_id}>{t.term_name}</option>
                ))}
              </select>
              <span>{totalCredits} credits</span>
            </div>

            {plan.course_ids.length === 0 ? (
              <p className="courses-muted planner-empty">No courses yet. Add some from the list on the right.</p>
            ) : (
              <ul className="planner-courses">
                {plan.course_ids.map((id) => {
                  const course = catalog.get(id);
                  const graph = graphs.get(id);
                  const same = new Set(plan.course_ids.filter((other) => other !== id));
                  const check =
                    graph === undefined
                      ? null
                      : graph === "error" || graph === null
                        ? "error"
                        : checkPrereqs(graph, id, { record, plannedBefore: NO_EARLIER_TERMS, plannedSame: same });
                  const credit = existingCredit(record, id);

                  return (
                    <li key={id} className="planner-course">
                      <div className="planner-course-main">
                        <Link
                          className="courses-code"
                          to={`/catalog/${encodeURIComponent(course?.course_identifier ?? "")}`}
                        >
                          {code(id)}
                        </Link>
                        <span className="courses-title">{course?.course_title}</span>
                        <span className="courses-muted planner-credits">{course?.credits ?? "?"} cr</span>

                        {check === null ? (
                          <span className="prereq-badge">Checking prerequisites…</span>
                        ) : check === "error" ? (
                          <span className="prereq-badge">
                            {graph === null ? "Prerequisite info unavailable" : "Couldn’t check prerequisites"}
                          </span>
                        ) : check.ok ? (
                          <span className="prereq-badge ok">
                            <CheckCircle2 size={14} aria-hidden="true" />
                            {check.hasPrereqs ? "Prerequisites met" : "No prerequisites"}
                          </span>
                        ) : (
                          <span className="prereq-badge warn">
                            <AlertTriangle size={14} aria-hidden="true" />
                            Prerequisites not met
                          </span>
                        )}
                        {credit && <span className="prereq-badge warn">Already have credit: {credit}</span>}

                        {check && check !== "error" && !check.ok && (
                          <ReasonList className="prereq-reasons" reasons={check.reasons} />
                        )}
                      </div>

                      <div className="planner-course-actions">
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={`Remove ${code(id)}`}
                          onClick={() => removeCourse(id)}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <aside className="courses-panel planner-search">
          <h2>Add courses</h2>
          <label htmlFor="planner-search">Search the catalog</label>
          <input
            id="planner-search"
            type="search"
            placeholder="Course code or title"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <p className="courses-muted planner-result-count">
            {results.count} matches{results.count > results.courses.length && `, showing ${results.courses.length}`}
          </p>
          <ul className="planner-results">
            {results.courses.map((course) => {
              const inPlan = plannedIds.has(course.course_id);
              return (
                <li key={course.course_id}>
                  <div>
                    <span className="courses-code">{course.course_identifier}</span>
                    <span className="courses-title">{course.course_title}</span>
                  </div>
                  <button
                    type="button"
                    className="courses-button secondary"
                    onClick={() => addCourse(course.course_id)}
                    disabled={inPlan}
                    aria-label={`Add ${course.course_identifier}`}
                  >
                    {inPlan ? "Added" : "Add"}
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </section>
  );
}
import { apiGet } from "./client";

// Usual first day of each kind of term, used when Team B's term has no
// start_date yet (their 2027 terms are stored without dates).
const SEASON_START = {
  intersession: "01-02",
  spring: "01-20",
  summer: "05-18",
  fall: "08-31",
};

// "Fall 2027" -> "2027-08-31". Returns "" if the name isn't "<Season> <Year>".
function startFromName(termName = "") {
  const match = /^(\w+)\s+(\d{4})$/.exec(termName.trim());
  const day = match && SEASON_START[match[1].toLowerCase()];
  return day ? `${match[2]}-${day}` : "";
}

// The term's start date, or one worked out from its name.
function startOf(term) {
  return term.start_date || startFromName(term.term_name);
}

let termsRequest;

// GET /terms -> [{ term_id, term_name, start_date, end_date }], oldest first
export function getTerms() {
  if (!termsRequest) {
    termsRequest = apiGet("/terms")
      .then((terms) => [...terms].sort((a, b) => startOf(a).localeCompare(startOf(b))))
      .catch((error) => {
        termsRequest = undefined;
        throw error;
      });
  }
  return termsRequest;
}

// Terms that have not started yet: the ones a student can plan.
export async function getPlanningTerms(today = new Date()) {
  const terms = await getTerms();
  const now = today.toISOString().slice(0, 10);
  return terms.filter((term) => startOf(term) > now);
}

import { apiPost } from "./client";

// Contract: POST /auth/login {email, password}
//   -> { access_token, user, student_profile }
// Team B checks the password with Supabase Auth against Team A's accounts.
export function login(email, password) {
  return apiPost("/auth/login", { email: email.trim(), password });
}

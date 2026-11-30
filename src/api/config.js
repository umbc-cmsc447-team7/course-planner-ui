// Which features still use mock data because Team B has not shipped the
// endpoint yet. Flip a flag to false once the real endpoint is live; the
// request/response shapes match the contract we sent Team B, so pages do not
// need to change.
//
//   terms -> GET  /terms                (mock: fixed list below in termAPI.js)
//   plans -> /plans CRUD                (mock: stored in this browser's localStorage)
//
// Login always uses Team B's POST /auth/login (Supabase Auth).
export const MOCK = {
  terms: true,
  plans: true,
};

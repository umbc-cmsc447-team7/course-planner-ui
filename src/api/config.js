// Which features still use mock data because Team B has not shipped the
// endpoint yet. Flip a flag to false once the real endpoint is live; the
// request/response shapes match the contract we sent Team B, so pages do not
// need to change.
//
//   terms -> GET  /terms                (mock: fixed list in termAPI.js)
//
// Login uses Team B's POST /auth/login. Plans always call Team B's /plans;
// nothing is saved in the browser.
export const MOCK = {
  terms: true,
};

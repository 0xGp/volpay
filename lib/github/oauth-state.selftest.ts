/**
 * Self-test: OAuth state encode/decode + return path for Connect modal.
 * Run: npx --yes tsx lib/github/oauth-state.selftest.ts
 */

import {
  buildGithubOauthReturnPath,
  encodeGithubOauthState,
  parseGithubOauthState,
} from "@/lib/github/oauth-state";

let failed = 0;

/**
 * Asserts a condition; logs FAIL and increments failed when false.
 * Inputs: label, condition. Output: none. Errors: none.
 */
function check(label: string, ok: boolean): void {
  if (ok) {
    console.log(`PASS ${label}`);
  } else {
    console.error(`FAIL ${label}`);
    failed += 1;
  }
}

check(
  "encode organiser without modal",
  encodeGithubOauthState("organiser") === "organiser",
);
check(
  "encode organiser with modal",
  encodeGithubOauthState("organiser", true) === "organiser:connect",
);
check(
  "encode worker with modal",
  encodeGithubOauthState("worker", true) === "worker:connect",
);

const parsed = parseGithubOauthState("organiser:connect");
check("parse role organiser", parsed.role === "organiser");
check("parse connectModal true", parsed.connectModal === true);

const plain = parseGithubOauthState("organiser");
check("parse plain organiser", plain.role === "organiser" && !plain.connectModal);

const legacy = parseGithubOauthState("worker");
check("parse legacy worker", legacy.role === "worker" && !legacy.connectModal);

const path = buildGithubOauthReturnPath({
  role: "organiser",
  connectModal: true,
  status: "connected",
  login: "godspowerufot",
});
check(
  "return path includes connect=1",
  path === "/organiser?connect=1&github=connected&login=godspowerufot",
);

const errPath = buildGithubOauthReturnPath({
  role: "organiser",
  connectModal: true,
  status: "error",
  reason: "oauth",
});
check(
  "error return path",
  errPath === "/organiser?connect=1&github=error&reason=oauth",
);

if (failed > 0) {
  console.error(`${failed} check(s) failed`);
  process.exit(1);
}
console.log("oauth-state.selftest OK");

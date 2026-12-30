// Our server for the tests in this folder, with paying turned on.
const backend = require("../backend");
const contest = require("../contest");

backend.state.sells = true;
// Without a parent's yes the app would ask for it first.
contest.state.hasAgreed = true;
void backend.start();

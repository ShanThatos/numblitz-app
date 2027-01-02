const backend = require("../backend");
const contest = require("../contest");

backend.state.sells = true;
contest.state.hasAgreed = true;
void backend.start();

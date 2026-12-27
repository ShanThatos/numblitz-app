// Our server for the tests in this folder, with paying turned on.
const backend = require("../backend");

backend.state.sells = true;
void backend.start();

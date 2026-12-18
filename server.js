let express;
try {
  express = require("express");
} catch (err) {
  express = require("./server/node_modules/express");
}
const backendApp = require("./server/server");

const app = express();
app.use(backendApp);

if (require.main === module) {
  const { PORT } = require("./server/config");
  app.listen(PORT, () => {
    console.log(`BM Collection server running at http://localhost:${PORT}`);
  });
}

module.exports = app;

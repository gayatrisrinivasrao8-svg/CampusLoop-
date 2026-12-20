require("dotenv").config();
const app = require("./src/app");
const connectToDb = require("./src/config/database")

const port = 8080;

app.listen(port, () => {
  console.log(`server is listening on port ${port}`);
});
connectToDb();

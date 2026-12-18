const app = require("./src/app");

const port = 8080

app.listen(port,() =>{
    console.log(`server is listening on port ${port}`)
})
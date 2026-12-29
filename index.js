const { MongoClient } = require("mongodb");
const express = require("express");
const app = express();
const cors = require("cors");
require("dotenv").config();
const port = 5000;

app.use(express.json());
app.use(cors());

let uri = process.env.MONGO_DB_URI;

const client = new MongoClient(uri);

async function run() {
  try {
    await client.connect();
    const database = client.db("hireloop_db");
    const jobCollection = database.collection("jobs");
    const companyCollection = database.collection("companies");

    app.post("/api/jobs", async (req, res) => {
      const job = req.body;
      const newJob = { ...job, createAt: new Date() };
      const result = await jobCollection.insertOne(newJob);
      res.send(result);
    });

    app.get("/api/jobs", async (req, res) => {
      const query = {};
      if (req.query.companyId) {
        query.companyId = req.query.companyId;
      }
      if (req.query.status) {
        query.status = req.query.status;
      }
      const cursor = jobCollection.find(query);
      const result = await cursor.toArray();
      res.send(result);
    });

    // company related apis //
    app.get("/api/my/companies", async (req, res) => {
      const query = {};
      if (req.query.recuiterId) {
        query.recuiterId = req.query.recuiterId;
      }
      const result = await companyCollection.findOne(query);
      res.send(result);
    });

    app.post("/api/companies", async (req, res) => {
      const company = req.body;
      const newCompany = {
        ...company,
        createdAt: new Date(),
      };
      const result = await companyCollection.insertOne(companyData);

      res.send(result);
    });

    await client.db("admin").command({ ping: 1 });
  } finally {
  }
}

run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});

const { MongoClient, ObjectId } = require("mongodb");
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();
const port = 5000;

app.use(express.json());
app.use(cors());

const uri = process.env.MONGO_DB_URI;
const client = new MongoClient(uri);

async function run() {
  try {
    await client.connect();

    const database = client.db("hireloop_db");
    const jobCollection = database.collection("jobs");
    const companyCollection = database.collection("companies");

    // =========================
    // Job APIs
    // =========================

    // Create Job
    app.post("/api/jobs", async (req, res) => {
      const job = req.body;

      const newJob = {
        ...job,
        createdAt: new Date(),
      };

      const result = await jobCollection.insertOne(newJob);

      res.send({
        acknowledged: result.acknowledged,
        insertedId: result.insertedId,
      });
    });

    // Get Company Jobs
    app.get("/api/jobs", async (req, res) => {
      const query = {};

      if (req.query.companyId) {
        query.companyId = req.query.companyId;
      }

      if (req.query.recruiterId) {
        query.recruiterId = req.query.recruiterId;
      }

      if (req.query.status) {
        query.status = req.query.status;
      }

      const jobs = await jobCollection.find(query).toArray();

      res.send(jobs);
    });

    app.get("/api/jobs/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await jobCollection.findOne(query);
      res.json(result);
    });
    // =========================
    // Company APIs
    // =========================

    // Get Recruiter Company
    app.get("/api/my/companies", async (req, res) => {
      const { recruiterId } = req.query;

      if (!recruiterId) {
        return res.status(400).send({
          message: "Recruiter ID is required",
        });
      }

      const company = await companyCollection.findOne({
        recruiterId,
      });

      res.json(company);
    });

    // Create Company
    app.post("/api/companies", async (req, res) => {
      const company = req.body;

      if (!company.recruiterId) {
        return res.status(400).send({
          message: "Recruiter ID is required",
        });
      }

      const existingCompany = await companyCollection.findOne({
        recruiterId: company.recruiterId,
      });

      if (existingCompany) {
        return res.status(409).send({
          message: "Company already exists",
        });
      }

      const newCompany = {
        ...company,
        createdAt: new Date(),
      };

      const result = await companyCollection.insertOne(newCompany);

      res.send({
        acknowledged: result.acknowledged,
        insertedId: result.insertedId,
      });
    });

    // Update Company
    app.patch("/api/companies/:id", async (req, res) => {
      const { id } = req.params;

      if (!ObjectId.isValid(id)) {
        return res.status(400).send({
          message: "Invalid company ID",
        });
      }

      const { _id, recruiterId, ...updatedData } = req.body;

      const result = await companyCollection.updateOne(
        { _id: new ObjectId(id) },
        {
          $set: {
            ...updatedData,
            updatedAt: new Date(),
          },
        },
      );

      res.send(result);
    });

    // Root route
    app.get("/", (req, res) => {
      res.send("Hello World!");
    });

    // Start server only after DB connection and route registration
    await client.db("admin").command({ ping: 1 });

    app.listen(port, () => {
      console.log("MongoDB connected successfully");
      console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
  }
}

run();

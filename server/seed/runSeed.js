import mongoose from "mongoose";
import dotenv from "dotenv";
import seedStatuses from "./status.seeder.js";
import seedUserRoles from "./userRoles.seeder.js";
import seedWorkflowArtifactTypes from "./workflowArtifactTypes.seeder.js";
import seedWorkflowNodeTypes from "./workflowNodeTypes.seeder.js";

dotenv.config();

const seeders = [seedStatuses, seedUserRoles, seedWorkflowArtifactTypes, seedWorkflowNodeTypes];

const runSeed = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is not defined");
    }

    await mongoose.connect(process.env.MONGODB_URI);
    for (const seed of seeders) {
      await seed();
    }
    console.log("All seeders completed successfully");
  } catch (error) {
    console.error("Seed error:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

await runSeed();

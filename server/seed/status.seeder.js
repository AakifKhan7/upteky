import Status from "../models/setting/Status/status.model.js";

const statuses = [
  "active",
  "inactive",
  "pending",
  "suspended",
  "banned",
  "verified",
  "unverified",
  "draft",
  "processing",
  "needs-review",
  "completed",
  "failed",
];

const seedStatuses = async () => {
  for (const status of statuses) {
    await Status.updateOne(
      { status },
      { $setOnInsert: { status, isDeleted: false } },
      { upsert: true }
    );
  }
  console.log("Statuses seeded successfully");
};

export default seedStatuses;

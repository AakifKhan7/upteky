import UserRole from "../models/User/UserRole.model.js";

const roles = [
  { name: "admin", description: "Administrator with full access" },
  { name: "user", description: "Regular user" },
];

const seedUserRoles = async () => {
  for (const role of roles) {
    await UserRole.updateOne(
      { name: role.name },
      { $setOnInsert: { ...role, isDeleted: false } },
      { upsert: true }
    );
  }
  console.log("User roles seeded successfully");
};

export default seedUserRoles;

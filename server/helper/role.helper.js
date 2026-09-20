import UserRole from "../models/User/UserRole.model.js";

const roleHelper = {
  findOrCreateRole: async (roleName) => {
    const name = (roleName || "").toLowerCase();
    if (!name) {
      throw new Error("Role name is required");
    }

    let role = await UserRole.findOne({ name, isDeleted: false });
    if (!role) {
      role = await UserRole.create({ name, description: `${name} role` });
    }
    return role._id;
  },
};

export default roleHelper;

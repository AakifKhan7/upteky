import bcrypt from "bcryptjs";

const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
const requirements =
  "Password must be at least 8 characters long and contain uppercase, lowercase, number, and special characters";

const passwordService = {
  requirements,

  validate: (password) => passwordPattern.test(password || ""),

  hash: async (password) => {
    if (!passwordService.validate(password)) {
      throw new Error(requirements);
    }

    return bcrypt.hash(password, 10);
  },

  compare: async (password, passwordHash) => bcrypt.compare(password, passwordHash),
};

export default passwordService;

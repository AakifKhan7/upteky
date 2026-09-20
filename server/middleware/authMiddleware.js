import jwt from "jsonwebtoken";
import User from "../models/User/User.model.js";
import statusHelper from "../helper/status.helper.js";

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

    if (!token) {
      return res.status(401).json({ message: "Access denied. No token provided." });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findOne({ _id: decoded.user.id, isDeleted: false }).populate({
      path: "role",
      match: { isDeleted: false },
      select: "name",
    });

    if (!user) {
      return res.status(401).json({ message: "Invalid token. User not found." });
    }

    const isActive = await statusHelper.isActiveStatus(user.accountStatus);
    if (!isActive) {
      return res.status(403).json({ message: "User account is not active." });
    }

    const roleName = user.role?.name;
    req.user = {
      _id: user._id,
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role?._id,
      roleName,
      isAdmin: roleName === "admin",
    };

    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({ message: "Invalid token." });
    }
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Token expired." });
    }

    console.error("Auth middleware error:", error);
    return res.status(500).json({ message: "Internal server error." });
  }
};

const isAdmin = (req, res, next) => {
  if (!req.user?.isAdmin) {
    return res.status(403).json({ message: "Access denied. Admin role required." });
  }
  next();
};

const authenticateServiceToken = (req, res, next) => {
  if (!process.env.SERVICE_TOKEN || req.headers["x-service-token"] !== process.env.SERVICE_TOKEN) {
    return res.status(401).json({ message: "Invalid service token." });
  }
  next();
};

const verifyResourceOwnership = (getResourceOwner) => async (req, res, next) => {
  try {
    const ownerId = await getResourceOwner(req);
    if (!ownerId) {
      return res.status(404).json({ message: "Resource not found." });
    }
    if (ownerId.toString() !== req.user.id.toString() && !req.user.isAdmin) {
      return res.status(403).json({ message: "Access denied. You do not own this resource." });
    }
    next();
  } catch (error) {
    console.error("Resource ownership verification error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

export { authenticateToken, isAdmin, authenticateServiceToken, verifyResourceOwnership };

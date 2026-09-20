import Status from "../models/setting/Status/status.model.js";

const statusHelper = {
  getStatusIdByName: async (statusName, createIfMissing = true) => {
    if (!statusName) {
      throw new Error("Status name is required");
    }

    const normalizedStatus = statusName.toLowerCase();
    const status = await Status.findOne({ status: normalizedStatus, isDeleted: false });
    if (status) {
      return status._id;
    }

    if (createIfMissing) {
      const newStatus = await Status.create({ status: normalizedStatus });
      return newStatus._id;
    }

    throw new Error(`Status '${normalizedStatus}' not found`);
  },

  getActiveStatusId: async () => statusHelper.getStatusIdByName("active"),

  isActiveStatus: async (statusRef) => {
    try {
      if (!statusRef) {
        return false;
      }

      if (statusRef.status) {
        return statusRef.status === "active" && statusRef.isDeleted !== true;
      }

      const statusId = statusRef._id || statusRef;
      const status = await Status.findOne({ _id: statusId, isDeleted: false });
      return status?.status === "active";
    } catch (error) {
      console.error("Status lookup error:", error);
      return false;
    }
  },
};

export default statusHelper;

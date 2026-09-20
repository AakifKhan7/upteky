import Example from "../models/Example/example.model.js";

const exampleHelper = {
  getOwner: async (req) => {
    const example = await Example.findOne({ _id: req.params.id, isDeleted: false }).select("createdBy");
    return example?.createdBy;
  },
};

export default exampleHelper;

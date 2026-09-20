import Example from "../../models/Example/example.model.js";

const exampleController = {
  add: async (req, res) => {
    try {
      const example = await Example.create({
        name: req.body.name,
        description: req.body.description,
        createdBy: req.user.id,
      });

      res.status(201).json({ message: "Example created successfully", example });
    } catch (error) {
      console.error("Add example error:", error);
      res.status(500).json({ message: "Server error creating example", error: error.message });
    }
  },

  update: async (req, res) => {
    try {
      const example = await Example.findOne({ _id: req.params.id, isDeleted: false });
      if (!example) {
        return res.status(404).json({ message: "Example not found" });
      }

      if (req.body.name !== undefined) example.name = req.body.name;
      if (req.body.description !== undefined) example.description = req.body.description;
      example.updatedBy = req.user.id;
      await example.save();

      res.json({ message: "Example updated successfully", example });
    } catch (error) {
      console.error("Update example error:", error);
      res.status(500).json({ message: "Server error updating example", error: error.message });
    }
  },

  list: async (req, res) => {
    try {
      const { id } = req.params;
      const { q, page = 1, limit = 20, sort = "-createdAt" } = req.query;
      const pageNumber = Math.max(Number(page) || 1, 1);
      const limitNumber = Math.min(Math.max(Number(limit) || 20, 1), 100);
      const filter = { isDeleted: false };

      if (!req.user.isAdmin) filter.createdBy = req.user.id;
      if (id) filter._id = id;
      if (q) filter.name = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

      if (id) {
        const example = await Example.findOne(filter);
        if (!example) {
          return res.status(404).json({ message: "Example not found" });
        }
        return res.json({ message: "Example fetched successfully", example });
      }

      const [examples, total] = await Promise.all([
        Example.find(filter)
          .sort(sort)
          .skip((pageNumber - 1) * limitNumber)
          .limit(limitNumber),
        Example.countDocuments(filter),
      ]);

      res.json({
        message: "Examples fetched successfully",
        examples,
        pagination: { page: pageNumber, limit: limitNumber, total },
      });
    } catch (error) {
      console.error("List example error:", error);
      res.status(500).json({ message: "Server error fetching examples", error: error.message });
    }
  },

  delete: async (req, res) => {
    try {
      const example = await Example.findOne({ _id: req.params.id, isDeleted: false });
      if (!example) {
        return res.status(404).json({ message: "Example not found" });
      }

      example.isDeleted = true;
      example.updatedBy = req.user.id;
      await example.save();

      res.json({ message: "Example deleted successfully" });
    } catch (error) {
      console.error("Delete example error:", error);
      res.status(500).json({ message: "Server error deleting example", error: error.message });
    }
  },
};

export default exampleController;

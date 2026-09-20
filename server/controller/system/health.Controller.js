import systemHealthService from "../../services/systemHealth.service.js";

const healthController = {
  list: async (req, res) => {
    try {
      const result = await systemHealthService.getStatus();
      res.json({
        message: result.status === "ok" ? "All FlowTwin services are ready" : "FlowTwin is running with unavailable dependencies",
        ...result,
      });
    } catch (error) {
      console.error("List health error:", error);
      res.status(500).json({ message: "Server health check failed", error: error.message });
    }
  },
};

export default healthController;

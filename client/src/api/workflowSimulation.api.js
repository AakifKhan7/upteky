import client from "./client.js";

const workflowSimulationApi = {
  list: (params = {}) => client.get("/workflow-simulations", { params }).then((response) => response.data),
  create: (payload) => client.post("/workflow-simulations", payload).then((response) => response.data),
  update: (id, payload) => client.put(`/workflow-simulations/${id}`, payload).then((response) => response.data),
  delete: (id) => client.delete(`/workflow-simulations/${id}`).then((response) => response.data),
};

export default workflowSimulationApi;

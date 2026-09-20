import client from "./client.js";

const workflowAnalysisApi = {
  list: (params = {}) => client.get("/workflow-analyses", { params }).then((response) => response.data),
  get: (id) => client.get(`/workflow-analyses/${id}`).then((response) => response.data),
  create: (payload) => client.post("/workflow-analyses", payload).then((response) => response.data),
  update: (id, payload) => client.put(`/workflow-analyses/${id}`, payload).then((response) => response.data),
  delete: (id) => client.delete(`/workflow-analyses/${id}`).then((response) => response.data),
};

export default workflowAnalysisApi;

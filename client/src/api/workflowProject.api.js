import client from "./client.js";

const workflowProjectApi = {
  list: (params = {}) => client.get("/workflow-projects", { params }).then((response) => response.data),
  get: (id) => client.get(`/workflow-projects/${id}`).then((response) => response.data),
  create: (payload) => client.post("/workflow-projects", payload).then((response) => response.data),
  update: (id, payload) => client.put(`/workflow-projects/${id}`, payload).then((response) => response.data),
  delete: (id) => client.delete(`/workflow-projects/${id}`).then((response) => response.data),
};

export default workflowProjectApi;

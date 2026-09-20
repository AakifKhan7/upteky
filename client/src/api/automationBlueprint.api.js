import client from "./client.js";

const automationBlueprintApi = {
  list: (params = {}) => client.get("/automation-blueprints", { params }).then((response) => response.data),
  create: (payload) => client.post("/automation-blueprints", payload).then((response) => response.data),
  update: (id, payload) => client.put(`/automation-blueprints/${id}`, payload).then((response) => response.data),
  delete: (id) => client.delete(`/automation-blueprints/${id}`).then((response) => response.data),
};

export default automationBlueprintApi;

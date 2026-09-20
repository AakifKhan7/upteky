import client from "./client.js";

const exampleApi = {
  list: (params) => client.get("/examples", { params }).then((response) => response.data),
  get: (id) => client.get(`/examples/${id}`).then((response) => response.data),
  add: (payload) => client.post("/examples", payload).then((response) => response.data),
  update: (id, payload) => client.put(`/examples/${id}`, payload).then((response) => response.data),
  delete: (id) => client.delete(`/examples/${id}`).then((response) => response.data),
};

export default exampleApi;

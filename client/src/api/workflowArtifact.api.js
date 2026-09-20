import client from "./client.js";

const workflowArtifactApi = {
  list: (params = {}) => client.get("/workflow-artifacts", { params }).then((response) => response.data),
  upload: ({ projectId, file, notes }) => {
    const formData = new FormData();
    formData.append("projectId", projectId);
    formData.append("file", file);
    if (notes) formData.append("notes", notes);
    return client.post("/workflow-artifacts", formData).then((response) => response.data);
  },
  update: (id, payload) => client.put(`/workflow-artifacts/${id}`, payload).then((response) => response.data),
  delete: (id) => client.delete(`/workflow-artifacts/${id}`).then((response) => response.data),
};

export default workflowArtifactApi;

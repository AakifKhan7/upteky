import client from "./client.js";

const systemApi = {
  health: () => client.get("/health").then((response) => response.data),
};

export default systemApi;

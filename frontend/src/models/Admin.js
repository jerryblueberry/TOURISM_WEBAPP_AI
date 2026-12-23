/** Admin model replaced — use /api/auth/me via Express */
export default {
  findById() {
    throw new Error('Admin model removed. Use getCurrentAdmin() which calls the API.');
  },
  findOne() {
    throw new Error('Admin model removed. Use getCurrentAdmin() which calls the API.');
  },
  countDocuments() {
    throw new Error('Admin model removed.');
  },
};
